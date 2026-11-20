import { Solar } from 'lunar-javascript'
import type { BirthInput, CastContext, Engine, Fact, Focus } from '@/core/types'
import { HUANGLI_SOURCE, XIU_SOURCE, termTrad, xiuInfo, zhixingTrad } from '@/data/huangli'
import type { XiuInfo } from '@/data/huangli'

export interface HuangliChart {
  /** ctx.now 依 BirthInput.timezone 換算的當地日期，'YYYY-MM-DD' */
  date: string
  timezone: string
  /** 當日農曆，例：'臘月廿五' 以數字表示 */
  lunar: { year: number; month: number; leap: boolean; day: number }
  /** 當日干支；月柱以節氣日分界（當日 00:00 計） */
  ganZhi: { year: string; month: string; day: string }
  /** 建除十二神值日 */
  jianChu: string
  /** 值日星宿（二十八宿） */
  xiu: { name: string } & XiuInfo
  /** 宜、忌；沒有可記載者為空陣列 */
  yi: string[]
  ji: string[]
  /** 沖煞：日支所沖的生肖與干支、煞方 */
  chong: { zhi: string; zodiac: string; ganZhi: string; sha: string }
  /** 當日日支與命主的關係 */
  ming: {
    yearZhi: string
    dayZhi: string
    /** 日支沖命主年支／日支 */
    clash: { year: boolean; day: boolean }
    /** 日支六合命主年支／日支 */
    he: { year: boolean; day: boolean }
  }
}

const ZHI = '子丑寅卯辰巳午未申酉戌亥'
const ZODIAC = '鼠牛虎兔龍蛇馬羊猴雞狗豬'
const TRUE_SOLAR_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/
const LIUHE: readonly (readonly [string, string])[] = [
  ['子', '丑'], ['寅', '亥'], ['卯', '戌'], ['辰', '酉'], ['巳', '申'], ['午', '未'],
]

const isClash = (a: string, b: string) => (ZHI.indexOf(a) - ZHI.indexOf(b) + 12) % 12 === 6
const isHe = (a: string, b: string) => LIUHE.some((p) => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a))

/** ctx.now 在指定時區的日曆日期。 */
export function localDate(now: Date, timezone: string): { y: number; m: number; d: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value)
  return { y: get('year'), m: get('month'), d: get('day') }
}

function terms(list: string[]): string[] {
  // lunar-javascript 以「无」表示該欄沒有可記載事項
  return list.filter((t) => t !== '无').map(termTrad)
}

function cast(input: BirthInput, ctx: CastContext): HuangliChart {
  const bm = TRUE_SOLAR_RE.exec(input.trueSolar)
  if (!bm) throw new Error(`trueSolar 格式錯誤：${input.trueSolar}`)
  const { y, m, d } = localDate(ctx.now, input.timezone)
  const lunar = Solar.fromYmd(y, m, d).getLunar()

  const dayZhi = lunar.getDayZhi()
  const chongZhi = ZHI[(ZHI.indexOf(dayZhi) + 6) % 12]
  // getDayChongDesc 形如 '(壬子)鼠'，括號內為所沖干支
  const chongGanZhi = /\((.{2})\)/.exec(lunar.getDayChongDesc())?.[1]
  if (!chongGanZhi || chongGanZhi[1] !== chongZhi) throw new Error(`沖煞解析失敗：${lunar.getDayChongDesc()}`)
  // 星宿名在資料檔以繁體為鍵；lunar-javascript 回傳簡體
  const xiuName = xiuKey(lunar.getXiu())

  // 命主：年支依立春精確時刻、日支依子初換日（與八字一致）；時辰不詳以 12:00 計
  const [h, mi] = input.timeKnown ? [Number(bm[4]), Number(bm[5])] : [12, 0]
  const ec = Solar.fromYmdHms(Number(bm[1]), Number(bm[2]), Number(bm[3]), h, mi, 0).getLunar().getEightChar()
  ec.setSect(1)
  const yearZhi = ec.getYearZhi()
  const birthDayZhi = ec.getDayZhi()

  return {
    date: `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
    timezone: input.timezone,
    lunar: {
      year: lunar.getYear(),
      month: Math.abs(lunar.getMonth()),
      leap: lunar.getMonth() < 0,
      day: lunar.getDay(),
    },
    ganZhi: { year: lunar.getYearInGanZhiExact(), month: lunar.getMonthInGanZhi(), day: lunar.getDayInGanZhi() },
    jianChu: zhixingTrad(lunar.getZhiXing()),
    xiu: { name: xiuName, ...xiuInfo(xiuName) },
    yi: terms(lunar.getDayYi()),
    ji: terms(lunar.getDayJi()),
    chong: {
      zhi: chongZhi,
      zodiac: ZODIAC[ZHI.indexOf(chongZhi)],
      ganZhi: chongGanZhi,
      sha: lunar.getDaySha(),
    },
    ming: {
      yearZhi,
      dayZhi: birthDayZhi,
      clash: { year: isClash(dayZhi, yearZhi), day: isClash(dayZhi, birthDayZhi) },
      he: { year: isHe(dayZhi, yearZhi), day: isHe(dayZhi, birthDayZhi) },
    },
  }
}

function annotate(chart: HuangliChart, focus: Focus): Fact[] {
  const topics = [focus.topic]
  const dayZhi = chart.ganZhi.day[1]
  const facts: Fact[] = [
    {
      id: 'huangli.yi',
      statement: `${chart.date} 宜：${chart.yi.length ? chart.yi.join('、') : '無'}`,
      source: HUANGLI_SOURCE,
      polarity: '吉',
      topics,
    },
    {
      id: 'huangli.ji',
      statement: `${chart.date} 忌：${chart.ji.length ? chart.ji.join('、') : '無'}`,
      source: HUANGLI_SOURCE,
      polarity: '凶',
      topics,
    },
    {
      id: `huangli.jianchu.${chart.jianChu}`,
      statement: `${chart.date}（${chart.ganZhi.day}日）建除十二神值「${chart.jianChu}」日。`,
      source: '建除十二神（通書）',
      polarity: null,
      topics,
    },
    {
      id: `huangli.xiu.${chart.xiu.name}`,
      statement: chart.xiu.song,
      source: `${XIU_SOURCE}·${chart.xiu.name}宿（${chart.xiu.luck}）`,
      polarity: chart.xiu.luck === '吉' ? '吉' : chart.xiu.luck === '凶' ? '凶' : null,
      topics,
    },
    {
      id: `huangli.chong.${chart.chong.zhi}`,
      statement: `${chart.ganZhi.day}日沖${chart.chong.zodiac}（${chart.chong.ganZhi}），煞${chart.chong.sha}。`,
      source: '沖煞（通書）',
      polarity: null,
      topics,
    },
  ]
  const { ming } = chart
  const rel = [
    ['year', '年支', ming.yearZhi],
    ['day', '日支', ming.dayZhi],
  ] as const
  for (const [k, label, zhi] of rel) {
    if (ming.clash[k]) {
      facts.push({
        id: `huangli.ming.clash.${k}`,
        statement: `今日日支${dayZhi}沖命主${label}${zhi}，是日不宜為命主起大事、遠行或動土。`,
        source: '地支六沖（通行命書）',
        polarity: '凶',
        topics,
      })
    }
    if (ming.he[k]) {
      facts.push({
        id: `huangli.ming.he.${k}`,
        statement: `今日日支${dayZhi}與命主${label}${zhi}六合，主順遂、得貴人與人和。`,
        source: '地支六合（通行命書）',
        polarity: '吉',
        topics,
      })
    }
  }
  return facts
}

/** 星宿簡體名 → 繁體鍵（資料檔只有 8 個簡繁不同字：虛婁畢參張軫…，其餘同形）。 */
function xiuKey(simplified: string): string {
  const MAP: Record<string, string> = { 虚: '虛', 娄: '婁', 毕: '畢', 参: '參', 张: '張', 轸: '軫' }
  return [...simplified].map((c) => MAP[c] ?? c).join('')
}

export const huangli: Engine<BirthInput, HuangliChart> = {
  id: 'huangli',
  kind: 'natal',
  version: '1.0.0',
  school: {
    library: 'lunar-javascript 1.7.8（宜忌、建除、星宿、沖煞皆其內建的《協紀辨方書》／通書資料）',
    date: 'ctx.now 依 BirthInput.timezone 換算的當地日曆日，一整天用同一份黃曆',
    month: '月柱以節氣當日分界（getDayYi 預設，不精算到分鐘）；建除十二神依月建與日支',
    jianChu: '建除十二神依 lunar-javascript：節氣當日與前一日同神（疊神）',
    clash: '只比對日支與命主年支（立春精確換年）、日支（子初換日）的六沖與六合；不論刑害破',
    charset: '宜忌用語以 OpenCC 轉為臺灣繁體後存於 src/data/huangli',
  },
  cast,
  annotate,
}
