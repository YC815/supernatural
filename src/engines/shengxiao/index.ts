import { Solar } from 'lunar-javascript'
import type { BirthInput, CastContext, Engine, Fact, Focus } from '@/core/types'
import { SHENGXIAO_DATA, TAISUI_SOURCE } from '@/data/shengxiao'
import type { TaisuiRelationKey } from '@/data/shengxiao'

const { zhi: ZHI, zodiac: ZODIAC } = SHENGXIAO_DATA

export interface ShengxiaoChart {
  /** 本命：出生年依立春換年 */
  birth: {
    ganZhi: string
    zhi: string
    zodiac: string
    /** 若改以農曆正月初一換年，生肖是否不同；相同為 null */
    byLunarNewYear: { ganZhi: string; zhi: string; zodiac: string } | null
    /** 時辰不詳且出生當天剛好立春，年柱無法確定 */
    boundaryAmbiguous: boolean
  }
  /** 流年：ctx.now 所在年，依立春換年 */
  taisui: { ganZhi: string; zhi: string; zodiac: string }
  /** 本命與太歲的關係（可多項並存，例：巳與申同時刑、破、合） */
  relations: TaisuiRelationKey[]
  /** 犯太歲：值、沖、刑、自刑、害、破 之一 */
  fanTaisui: boolean
  /** 本命生肖的三合、六合夥伴（不含自己） */
  friends: {
    sanhe: { zhi: string; zodiac: string }[]
    liuhe: { zhi: string; zodiac: string } | null
  }
}

const TRUE_SOLAR_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/
/** lunar-javascript 的節氣時刻是北京時間。 */
const BEIJING_OFFSET_MS = 8 * 3600_000

const FAN: readonly TaisuiRelationKey[] = ['zhi', 'chong', 'xing', 'zixing', 'hai', 'po']

const zodiacOf = (zhi: string) => ZODIAC[ZHI.indexOf(zhi)]

const samePair = (pair: readonly string[], a: string, b: string) =>
  (pair[0] === a && pair[1] === b) || (pair[0] === b && pair[1] === a)

/** a、b 兩地支的關係；a 為本命、b 為太歲。 */
export function relationsOf(a: string, b: string): TaisuiRelationKey[] {
  const ia = ZHI.indexOf(a)
  const ib = ZHI.indexOf(b)
  if (ia < 0 || ib < 0) throw new Error(`非地支：${a}、${b}`)
  const d = SHENGXIAO_DATA
  const out: TaisuiRelationKey[] = []
  if (a === b) out.push('zhi')
  if ((ia - ib + 12) % 12 === 6) out.push('chong')
  if (d.xing.some((p) => samePair(p, a, b))) out.push('xing')
  if (a === b && d.zixing.includes(a)) out.push('zixing')
  if (d.hai.some((p) => samePair(p, a, b))) out.push('hai')
  if (d.po.some((p) => samePair(p, a, b))) out.push('po')
  if (a !== b && d.sanhe.some((g) => g.includes(a) && g.includes(b))) out.push('sanhe')
  if (d.liuhe.some((p) => samePair(p, a, b))) out.push('liuhe')
  return out
}

function ganZhiExact(y: number, m: number, d: number, h: number, mi: number): string {
  return Solar.fromYmdHms(y, m, d, h, mi, 0).getLunar().getYearInGanZhiExact()
}

function cast(input: BirthInput, ctx: CastContext): ShengxiaoChart {
  const m = TRUE_SOLAR_RE.exec(input.trueSolar)
  if (!m) throw new Error(`trueSolar 格式錯誤：${input.trueSolar}`)
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const [h, mi] = input.timeKnown ? [Number(m[4]), Number(m[5])] : [12, 0]

  const birthLunar = Solar.fromYmdHms(y, mo, d, h, mi, 0).getLunar()
  const birthGz = birthLunar.getYearInGanZhiExact()
  const lunarGz = birthLunar.getYearInGanZhi()
  const boundaryAmbiguous =
    !input.timeKnown && ganZhiExact(y, mo, d, 0, 0) !== ganZhiExact(y, mo, d, 23, 59)

  const bz = birthGz[1]
  const lz = lunarGz[1]

  // ctx.now 是 UTC 瞬間；換成北京時間的牆上時間才能對上節氣表
  const nowBj = new Date(ctx.now.getTime() + BEIJING_OFFSET_MS)
  const nowGz = ganZhiExact(
    nowBj.getUTCFullYear(),
    nowBj.getUTCMonth() + 1,
    nowBj.getUTCDate(),
    nowBj.getUTCHours(),
    nowBj.getUTCMinutes(),
  )
  const tz = nowGz[1]

  const relations = relationsOf(bz, tz)
  const group = SHENGXIAO_DATA.sanhe.find((g) => g.includes(bz))!
  const he = SHENGXIAO_DATA.liuhe.find((p) => p.includes(bz))!

  return {
    birth: {
      ganZhi: birthGz,
      zhi: bz,
      zodiac: zodiacOf(bz),
      byLunarNewYear: lz === bz ? null : { ganZhi: lunarGz, zhi: lz, zodiac: zodiacOf(lz) },
      boundaryAmbiguous,
    },
    taisui: { ganZhi: nowGz, zhi: tz, zodiac: zodiacOf(tz) },
    relations,
    fanTaisui: relations.some((r) => FAN.includes(r)),
    friends: {
      sanhe: group.filter((z) => z !== bz).map((z) => ({ zhi: z, zodiac: zodiacOf(z) })),
      liuhe: (() => {
        const other = he[0] === bz ? he[1] : he[0]
        return { zhi: other, zodiac: zodiacOf(other) }
      })(),
    },
  }
}

function annotate(chart: ShengxiaoChart, focus: Focus): Fact[] {
  const { birth, taisui } = chart
  const facts: Fact[] = chart.relations.map((r) => {
    const t = SHENGXIAO_DATA.taisui[r]
    return {
      id: `shengxiao.taisui.${r}`,
      statement: `屬${birth.zodiac}（${birth.ganZhi}年生）逢${taisui.ganZhi}${taisui.zodiac}年，${t.name}：${t.text}`,
      source: TAISUI_SOURCE,
      polarity: t.polarity,
      topics: [focus.topic],
    }
  })
  const { sanhe, liuhe } = chart.friends
  const zt = SHENGXIAO_DATA.zodiacText
  facts.push({
    id: 'shengxiao.zodiac.sanhe',
    statement: `屬${birth.zodiac}三合${sanhe.map((s) => s.zodiac).join('、')}：${zt.sanhe.text}`,
    source: TAISUI_SOURCE,
    polarity: zt.sanhe.polarity,
    topics: [focus.topic],
  })
  if (liuhe) {
    facts.push({
      id: 'shengxiao.zodiac.liuhe',
      statement: `屬${birth.zodiac}六合${liuhe.zodiac}：${zt.liuhe.text}`,
      source: TAISUI_SOURCE,
      polarity: zt.liuhe.polarity,
      topics: [focus.topic],
    })
  }
  return facts
}

export const shengxiao: Engine<BirthInput, ShengxiaoChart> = {
  id: 'shengxiao',
  kind: 'natal',
  version: '1.0.0',
  school: {
    library: 'lunar-javascript',
    birthYear: '以立春精確時刻換年（getYearInGanZhiExact）；chart.byLunarNewYear 另附以農曆正月初一換年的生肖',
    taisuiYear: '流年太歲依 ctx.now（換算為北京時間）所在年，同樣以立春精確時刻換年',
    solarTime: '出生時間取真太陽時（trueSolar），與八字一致',
    timeUnknown: '時辰不詳以 12:00 計；出生當天剛好立春則 chart.birth.boundaryAmbiguous 為 true',
    fanTaisui: '犯太歲＝值、沖、刑（含自刑）、害、破；三合、六合太歲為吉',
    relations: '六沖、六合、三合、三刑（子卯、寅巳申、丑戌未）、自刑（辰午酉亥）、六害、六破，依通行命書地支關係',
  },
  cast,
  annotate,
}
