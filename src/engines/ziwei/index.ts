import { astro, version as iztroVersion } from 'iztro'
import type { BirthInput, CastContext, Engine, Fact, Focus, Topic } from '@/core/types'
import { starText } from '@/data/ziwei'

/** 時辰不詳：design 規定不排紫微。 */
export class ZiweiUnavailableError extends Error {
  constructor(message = '時辰不詳，不排紫微斗數') {
    super(message)
    this.name = 'ZiweiUnavailableError'
  }
}

export type ZiweiInput = BirthInput

export type Mutagen = '祿' | '權' | '科' | '忌'

export interface ZiweiStar {
  name: string
  /** 廟旺利平陷等；iztro 沒有亮度資料時為 null */
  brightness: string | null
  /** 本命四化；沒有為 null */
  mutagen: Mutagen | null
}

export interface ZiweiPalace {
  /** 宮名，例：'命宮'、'夫妻' */
  name: string
  stem: string
  branch: string
  isBody: boolean
  majorStars: ZiweiStar[]
  minorStars: ZiweiStar[]
  /** 大限起訖虛歲（含） */
  decadal: { from: number; to: number }
}

export interface ZiweiChart {
  /** 送進 iztro 的公曆日期（未做晚子時進日；進日由 iztro 內部處理） */
  solarDate: string
  /** iztro 時辰索引：0 早子、1 丑 … 11 亥、12 晚子 */
  timeIndex: number
  lunarDate: string
  chineseDate: string
  soulBranch: string
  bodyBranch: string
  fiveElementsClass: string
  /** 固定順序：iztro 的宮位索引（index 0 = 寅宮），對宮 = (i + 6) % 12 */
  palaces: ZiweiPalace[]
  /** ctx.now 當日 */
  asOf: string
  /** ctx.now 所在大限落在哪個本命宮；尚未起運為 null */
  currentDecadal: { palace: string; branch: string; from: number; to: number } | null
  /** 流年命宮落在哪個本命宮 */
  yearly: { stem: string; branch: string; soulPalace: string; nominalAge: number }
}

const MUTAGENS: ReadonlySet<string> = new Set(['祿', '權', '科', '忌'])

/** 問題類別對應的宮位；命宮一律另取。 */
export const TOPIC_PALACE: Record<Topic, string> = {
  感情: '夫妻',
  事業: '官祿',
  財運: '財帛',
  健康: '疾厄',
  學業: '官祿',
  其他: '命宮',
}

/** 真太陽時 'YYYY-MM-DDTHH:mm' → iztro 的日期與時辰索引。23 點起為晚子時（12）。 */
export function toIztroTime(trueSolar: string): { date: string; timeIndex: number } {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(trueSolar)
  if (!m) throw new Error(`trueSolar 格式錯誤：${trueSolar}`)
  const [y, mo, d, h] = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])]
  const timeIndex = h === 23 ? 12 : Math.floor((h + 1) / 2)
  return { date: `${y}-${mo}-${d}`, timeIndex }
}

function pickStar(s: { name: string; brightness?: string; mutagen?: string }): ZiweiStar {
  return {
    name: s.name,
    brightness: s.brightness ? s.brightness : null,
    mutagen: s.mutagen && MUTAGENS.has(s.mutagen) ? (s.mutagen as Mutagen) : null,
  }
}

function cast(input: ZiweiInput, ctx: CastContext): ZiweiChart {
  if (!input.timeKnown) throw new ZiweiUnavailableError()

  const { date, timeIndex } = toIztroTime(input.trueSolar)
  const a = astro.bySolar(date, timeIndex, input.gender === 'male' ? '男' : '女', true, 'zh-TW')

  const palaces: ZiweiPalace[] = a.palaces.map((p) => ({
    name: p.name,
    stem: p.heavenlyStem,
    branch: p.earthlyBranch,
    isBody: p.isBodyPalace,
    majorStars: p.majorStars.map(pickStar),
    minorStars: p.minorStars.map(pickStar),
    decadal: { from: p.decadal.range[0], to: p.decadal.range[1] },
  }))

  const asOf = ctx.now.toISOString().slice(0, 10)
  const [ay, am, ad] = asOf.split('-').map(Number)
  // 時辰固定給 6（午），避免 iztro 讀系統時鐘；小時以下的運限不用。
  const h = a.horoscope(`${ay}-${am}-${ad}`, 6)

  const decadalPalace = palaces[h.decadal.index]
  const yearlyPalace = palaces[h.yearly.index]

  return {
    solarDate: date,
    timeIndex,
    lunarDate: a.lunarDate,
    chineseDate: a.chineseDate,
    soulBranch: a.earthlyBranchOfSoulPalace,
    bodyBranch: a.earthlyBranchOfBodyPalace,
    fiveElementsClass: a.fiveElementsClass,
    palaces,
    asOf,
    currentDecadal: decadalPalace
      ? {
          palace: decadalPalace.name,
          branch: decadalPalace.branch,
          from: decadalPalace.decadal.from,
          to: decadalPalace.decadal.to,
        }
      : null,
    yearly: {
      stem: h.yearly.heavenlyStem,
      branch: h.yearly.earthlyBranch,
      soulPalace: yearlyPalace.name,
      nominalAge: h.age.nominalAge,
    },
  }
}

function palaceFacts(chart: ZiweiChart, name: string, topic: Topic): Fact[] {
  const idx = chart.palaces.findIndex((p) => p.name === name)
  if (idx < 0) throw new Error(`找不到宮位：${name}`)
  const palace = chart.palaces[idx]
  const empty = palace.majorStars.length === 0
  // 空宮借對宮主星
  const stars = empty ? chart.palaces[(idx + 6) % 12].majorStars : palace.majorStars
  const kind = empty ? 'borrowed' : 'star'

  return stars.flatMap((s) => {
    const text = starText(s.name)
    if (!text) return []
    return [
      {
        id: `ziwei.palace.${name}.${kind}.${s.name}`,
        statement: text.text,
        source: `紫微斗數全書·諸星問答論·${s.name}`,
        polarity: null,
        topics: [topic],
      },
    ]
  })
}

function annotate(chart: ZiweiChart, focus: Focus): Fact[] {
  const names = [...new Set(['命宮', TOPIC_PALACE[focus.topic]])]
  return names.flatMap((n) => palaceFacts(chart, n, focus.topic))
}

export const ziwei: Engine<ZiweiInput, ZiweiChart> = {
  id: 'ziwei',
  kind: 'natal',
  version: '1.0.0',
  school: {
    library: 'iztro',
    libraryVersion: iztroVersion,
    solarTime: '真太陽時',
    lateZi: '晚子時（23:00–23:59）算次日（iztro 預設 dayDivide:forward，日柱與農曆日進一天）',
    sihua:
      '通行版十干四化（iztro 預設，未自訂 mutagens）：甲廉破武陽、乙機梁紫陰、丙同機昌廉、丁陰同機巨、戊貪陰弼機、己武貪梁曲、庚陽武陰同、辛巨陽曲昌、壬梁紫左武、癸破巨陰貪',
    yearDivide: '正月初一換年（iztro 預設 normal）',
    horoscopeDivide: '運限以正月初一為界（iztro 預設 normal）',
    fixLeap: '修正閏月：以農曆十五日為界（bySolar fixLeap:true）',
    emptyPalace: '借對宮主星',
    text: '《紫微斗數全書》',
  },
  cast,
  annotate,
}
