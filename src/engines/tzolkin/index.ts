import type { BirthInput, Engine, Fact, Focus } from '@/core/types'
import { DAY_SIGNS, TONES, TZOLKIN_SOURCE, type DaySign, type ToneInfo } from '@/data/tzolkin'

/** GMT 對應常數：JDN 584283 = 馬雅長紀曆 0.0.0.0.0（4 Ajaw 8 Kumk'u）。 */
export const GMT_CORRELATION = 584283

/** 1970-01-01 的儒略日數（正午制整數，以午夜起算的日期）。 */
const JDN_UNIX_EPOCH = 2440588

export interface TzolkinChart {
  /** 'YYYY-MM-DD'，取自 localCivil */
  date: string
  /** 儒略日數（以當地民用日期計，proleptic 格里曆） */
  jdn: number
  /** 自 0.0.0.0.0 起算的日數（可為負） */
  longCountDays: number
  /** 1–260，1 Imix 為 Kin 1 */
  kin: number
  /** 1–13 */
  tone: number
  toneInfo: ToneInfo
  /** 日名（Day Sign） */
  sign: DaySign
  /** 傳統寫法，例：'4 Ajaw' */
  label: string
}

const mod = (a: number, n: number) => ((a % n) + n) % n

function parseDate(localCivil: string): { y: number; m: number; d: number; date: string } {
  const date = localCivil.slice(0, 10)
  const mt = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!mt) throw new Error(`localCivil 日期格式不符：${localCivil}`)
  const [y, m, d] = [Number(mt[1]), Number(mt[2]), Number(mt[3])]
  const probe = new Date(0)
  probe.setUTCFullYear(y, m - 1, d)
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) {
    throw new Error(`不存在的日期：${date}`)
  }
  return { y, m, d, date }
}

/** 格里曆（proleptic）日期 → 儒略日數；用 UTC 日數推，避免自己寫曆法公式。 */
export function toJdn(y: number, m: number, d: number): number {
  const t = new Date(0)
  t.setUTCFullYear(y, m - 1, d)
  return Math.round(t.getTime() / 86_400_000) + JDN_UNIX_EPOCH
}

/**
 * 長紀曆日數 → Tzolk'in。0.0.0.0.0 = 4 Ajaw：調性 (n+3)%13+1；日名 (n+19)%20；
 * Kin 為在 260 日輪中的位置，1 Imix = 1，故 4 Ajaw = 160。
 */
export function tzolkinOf(longCountDays: number): { kin: number; tone: number; signIndex: number } {
  const tone = mod(longCountDays + 3, 13) + 1
  const signIndex = mod(longCountDays + 19, 20)
  const kin = mod(longCountDays + 159, 260) + 1
  return { kin, tone, signIndex }
}

function cast(input: BirthInput): TzolkinChart {
  const { y, m, d, date } = parseDate(input.localCivil)
  const jdn = toJdn(y, m, d)
  const longCountDays = jdn - GMT_CORRELATION
  const { kin, tone, signIndex } = tzolkinOf(longCountDays)
  const sign = DAY_SIGNS[signIndex]
  return { date, jdn, longCountDays, kin, tone, toneInfo: TONES[tone - 1], sign, label: `${tone} ${sign.name}` }
}

function annotate(chart: TzolkinChart, focus: Focus): Fact[] {
  const topics = [focus.topic]
  return [
    {
      id: `tzolkin.sign.${chart.sign.id}`,
      statement: `日名 ${chart.sign.name}（${chart.sign.zh}，${chart.sign.gloss}）：${chart.sign.meaning}`,
      source: `${TZOLKIN_SOURCE}·日名·${chart.sign.name}`,
      polarity: null,
      topics,
    },
    {
      id: `tzolkin.tone.${chart.tone}`,
      statement: `調性 ${chart.tone}（${chart.toneInfo.name}）：${chart.toneInfo.meaning}`,
      source: `${TZOLKIN_SOURCE}·調性·${chart.tone}`,
      polarity: null,
      topics,
    },
  ]
}

export const tzolkin: Engine<BirthInput, TzolkinChart> = {
  id: 'tzolkin',
  kind: 'natal',
  version: '1.0.0',
  school: {
    correlation: `GMT ${GMT_CORRELATION}（Goodman–Martinez–Thompson）`,
    variant: "傳統 Tzolk'in 日曆，採尤卡坦日名；不採 Dreamspell（二選一，Dreamspell 的 Kin 另有錨點且略過 2/29）",
    kin: '1–260，1 Imix 為 Kin 1，以 GMT 長紀曆日數推得',
    interpretation: '日名與調性意涵為現代通行說法，llm 白話整理，非古典原典斷語',
    calendar: '當地民用日期，不論時辰；日期以 proleptic 格里曆換算',
  },
  cast,
  annotate,
}
