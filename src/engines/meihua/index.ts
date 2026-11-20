import { Solar } from 'lunar-javascript'
import type { Engine, Fact, Focus, QuestionInput } from '@/core/types'
import { TRIGRAMS, hexagramByLines, hexagramByName } from '@/data/iching'
import type { TrigramName, YinYang } from '@/data/iching'
import { tiyongText } from '@/data/meihua'
import type { TiyongRelation } from '@/data/meihua'

export interface HexRef {
  number: number
  name: string
}

export type RelationScope = '本卦' | '互卦上' | '互卦下' | '變卦'

export interface MeihuaNumbers {
  /** 年支序，子 1 … 亥 12 */
  year: number
  /** 農曆月，閏月照該月數 */
  month: number
  /** 農曆日 1–30 */
  day: number
  /** 時支序，子 1 … 亥 12（23 點起算子時） */
  hour: number
}

export interface MeihuaRelation {
  scope: RelationScope
  other: TrigramName
  relation: TiyongRelation
}

export interface MeihuaChart {
  numbers: MeihuaNumbers
  /** 農曆日期的文字表示，供顯示 */
  lunar: string
  upper: TrigramName
  lower: TrigramName
  /** 動爻 1–6 */
  moving: number
  primary: HexRef
  mutual: HexRef
  changed: HexRef
  ti: TrigramName
  yong: TrigramName
  relations: MeihuaRelation[]
}

type Lines = [YinYang, YinYang, YinYang, YinYang, YinYang, YinYang]
type Wuxing = '木' | '火' | '土' | '金' | '水'

/** 先天八卦數：index 0 = 1（乾）… index 7 = 8（坤）。 */
const XIANTIAN: readonly TrigramName[] = ['乾', '兌', '離', '震', '巽', '坎', '艮', '坤']

const WUXING: Record<TrigramName, Wuxing> = {
  乾: '金', 兌: '金', 離: '火', 震: '木', 巽: '木', 坎: '水', 艮: '土', 坤: '土',
}

/** 五行相生環。環上往後 1 步為我生，2 步為我剋，3 步為剋我，4 步為生我。 */
const SHENG_CYCLE: readonly Wuxing[] = ['木', '火', '土', '金', '水']

/** 以「用卦相對體卦在相生環上的步數」查體用關係。 */
const RELATION_BY_STEP: readonly TiyongRelation[] = [
  '比和', // 0：同五行
  '體生用', // 1：體生用
  '體剋用', // 2：體剋用
  '用剋體', // 3：用剋體
  '用生體', // 4：用生體
]

const TRIGRAM_BY_LINES = new Map(
  (Object.keys(TRIGRAMS) as TrigramName[]).map((name) => [TRIGRAMS[name].join(''), name]),
)

const SCOPE_ID: Record<RelationScope, string> = {
  本卦: 'primary',
  互卦上: 'mutual-upper',
  互卦下: 'mutual-lower',
  變卦: 'changed',
}

/** 餘數取值：餘 0 作 modulus。 */
function wrap(n: number, modulus: number): number {
  const r = n % modulus
  return r === 0 ? modulus : r
}

/** 時（0–23）→ 時支序，子 1 … 亥 12；23 點起算子時。 */
export function hourBranchIndex(hour: number): number {
  return (Math.floor((hour + 1) / 2) % 12) + 1
}

/** 體卦與另一卦的五行關係。 */
export function tiyongRelation(ti: TrigramName, other: TrigramName): TiyongRelation {
  const from = SHENG_CYCLE.indexOf(WUXING[ti])
  const to = SHENG_CYCLE.indexOf(WUXING[other])
  return RELATION_BY_STEP[(to - from + 5) % 5]
}

function trigramOf(lines: readonly YinYang[]): TrigramName {
  const name = TRIGRAM_BY_LINES.get(lines.join(''))
  if (!name) throw new Error(`不是八卦：${lines.join('')}`)
  return name
}

function ref(lines: Lines): HexRef {
  const h = hexagramByLines(lines)
  return { number: h.number, name: h.name }
}

/**
 * 數 → 卦的純計算：年月日時四個數起卦。
 * 上卦＝(年+月+日) mod 8；下卦＝(年+月+日+時) mod 8；動爻＝(年+月+日+時) mod 6；餘 0 作模數。
 */
export function chartFromNumbers(numbers: MeihuaNumbers): Omit<MeihuaChart, 'lunar'> {
  const ymd = numbers.year + numbers.month + numbers.day
  const total = ymd + numbers.hour
  const upper = XIANTIAN[wrap(ymd, 8) - 1]
  const lower = XIANTIAN[wrap(total, 8) - 1]
  const moving = wrap(total, 6)

  const lines = [...TRIGRAMS[lower], ...TRIGRAMS[upper]] as Lines
  const mutualLines = [...lines.slice(1, 4), ...lines.slice(2, 5)] as Lines
  const changedLines = lines.map((v, i) => (i === moving - 1 ? 1 - v : v)) as Lines

  // 動爻所在的三爻卦為用，另一個為體；變卦中取由用卦變出的那個卦
  const movingInLower = moving <= 3
  const yong = movingInLower ? lower : upper
  const ti = movingInLower ? upper : lower
  const changedTrigram = trigramOf(movingInLower ? changedLines.slice(0, 3) : changedLines.slice(3))

  const others: [RelationScope, TrigramName][] = [
    ['本卦', yong],
    ['互卦上', trigramOf(mutualLines.slice(3))],
    ['互卦下', trigramOf(mutualLines.slice(0, 3))],
    ['變卦', changedTrigram],
  ]

  return {
    numbers,
    upper,
    lower,
    moving,
    primary: ref(lines),
    mutual: ref(mutualLines),
    changed: ref(changedLines),
    ti,
    yong,
    relations: others.map(([scope, other]) => ({ scope, other, relation: tiyongRelation(ti, other) })),
  }
}

const ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']

/** UTC 瞬間 → 指定時區當地的年月日時。 */
function localParts(instant: string, timeZone: string) {
  const date = new Date(instant)
  if (Number.isNaN(date.getTime())) throw new Error(`askedAt 不是有效時間：${instant}`)
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
  }).formatToParts(date)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour') }
}

/** 不使用 ctx（亂數與現在時間）：結果只由 askedAt 與 timezone 決定。 */
function cast(input: QuestionInput): MeihuaChart {
  const local = localParts(input.askedAt, input.timezone)
  const lunar = Solar.fromYmdHms(local.year, local.month, local.day, local.hour, 0, 0).getLunar()
  const numbers: MeihuaNumbers = {
    year: ZHI.indexOf(lunar.getYearZhi()) + 1,
    month: Math.abs(lunar.getMonth()),
    day: lunar.getDay(),
    hour: hourBranchIndex(local.hour),
  }
  const lunarText = `${lunar.getYearInChinese()}年${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`
  return { ...chartFromNumbers(numbers), lunar: lunarText }
}

function annotate(chart: MeihuaChart, focus: Focus): Fact[] {
  const topics = [focus.topic]
  const tiyongFacts = chart.relations.map(({ scope, relation }): Fact => {
    const entry = tiyongText(relation)
    return {
      id: `meihua.tiyong.${SCOPE_ID[scope]}.${relation}`,
      statement: entry.text,
      source: '梅花易數·體用總訣',
      polarity: entry.polarity,
      topics,
    }
  })

  const hex = hexagramByName(chart.primary.name)
  const yao = hex.yao[chart.moving - 1]
  const yaoFact: Fact = {
    id: `meihua.hex.${hex.name}.yao.${yao.position}`,
    statement: yao.text,
    source: `周易·${hex.name}卦·${yao.label}`,
    polarity: null,
    topics,
  }
  return [...tiyongFacts, yaoFact]
}

export const meihua: Engine<QuestionInput, MeihuaChart> = {
  id: 'meihua',
  kind: 'divination',
  version: '1.0.0',
  school: {
    method: '年月日時起卦',
    numbers: '先天八卦數',
    calendar: '農曆，年取地支',
    tiyong: '動爻所在為用卦',
  },
  cast,
  annotate,
}
