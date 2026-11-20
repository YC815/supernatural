/**
 * Vimshottari 大運（純函式）。
 *
 * 規則（Brihat Parashara Hora Shastra「Vimshottari dasa」章的通行算法）：
 * - 九曜依序 Ketu 7、Venus 20、Sun 6、Moon 10、Mars 7、Rahu 18、Jupiter 16、Saturn 19、Mercury 17 年，共 120 年。
 * - 二十七宿依序由上述九曜輪流主管（Ashwini＝Ketu、Bharani＝Venus…）。
 * - 出生時月亮所在星宿的主星為首運；首運已過的比例 = 月亮在該宿已走過的弧長 / 13°20′。
 * - 副運（antardasha）自大運主星起，依同一順序輪轉；長度 = 大運年數 × 副運主星年數 / 120。
 * - 一年取 365.25 日（儒略年），寫進 engine school。
 */

export type GrahaId = 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn' | 'Rahu' | 'Ketu'

export const DASHA_ORDER: readonly GrahaId[] = [
  'Ketu',
  'Venus',
  'Sun',
  'Moon',
  'Mars',
  'Rahu',
  'Jupiter',
  'Saturn',
  'Mercury',
]

export const DASHA_YEARS: Record<GrahaId, number> = {
  Ketu: 7,
  Venus: 20,
  Sun: 6,
  Moon: 10,
  Mars: 7,
  Rahu: 18,
  Jupiter: 16,
  Saturn: 19,
  Mercury: 17,
}

export const DASHA_YEAR_DAYS = 365.25
const YEAR_MS = DASHA_YEAR_DAYS * 86400000
export const NAKSHATRA_SPAN = 40 / 3

export interface DashaPeriod {
  lord: GrahaId
  /** UTC ISO */
  start: string
  /** UTC ISO */
  end: string
}

export interface Mahadasha extends DashaPeriod {
  antardashas: DashaPeriod[]
}

export interface CurrentDasha {
  maha: DashaPeriod
  antar: DashaPeriod
}

export interface Vimshottari {
  /** 首運主星 */
  startLord: GrahaId
  /** 出生時首運剩餘年數 */
  balanceYears: number
  /** 自首運起點（早於出生）起連續九運，共 120 年 */
  mahadashas: Mahadasha[]
  /** ctx.now 所在的大運與副運；超出 120 年或早於出生為 null */
  current: CurrentDasha | null
}

/** 星宿序（0–26）的主星。 */
export function nakshatraLord(index: number): GrahaId {
  return DASHA_ORDER[index % 9]
}

function rotation(from: GrahaId): GrahaId[] {
  const i = DASHA_ORDER.indexOf(from)
  return [...DASHA_ORDER.slice(i), ...DASHA_ORDER.slice(0, i)]
}

function iso(ms: number): string {
  return new Date(Math.round(ms)).toISOString()
}

function antardashas(maha: GrahaId, startMs: number): DashaPeriod[] {
  let t = startMs
  return rotation(maha).map((lord) => {
    const len = ((DASHA_YEARS[maha] * DASHA_YEARS[lord]) / 120) * YEAR_MS
    const p = { lord, start: iso(t), end: iso(t + len) }
    t += len
    return p
  })
}

function within(p: DashaPeriod, ms: number): boolean {
  return Date.parse(p.start) <= ms && ms < Date.parse(p.end)
}

/** 由月亮恆星黃經、出生瞬間與現在時刻排 Vimshottari。 */
export function vimshottari(moonSidereal: number, birth: Date, now: Date): Vimshottari {
  const index = Math.floor(moonSidereal / NAKSHATRA_SPAN)
  const elapsedFrac = (moonSidereal - index * NAKSHATRA_SPAN) / NAKSHATRA_SPAN
  const startLord = nakshatraLord(index)
  const firstYears = DASHA_YEARS[startLord]
  const birthMs = birth.getTime()

  let t = birthMs - elapsedFrac * firstYears * YEAR_MS
  const mahadashas: Mahadasha[] = rotation(startLord).map((lord) => {
    const len = DASHA_YEARS[lord] * YEAR_MS
    const m = { lord, start: iso(t), end: iso(t + len), antardashas: antardashas(lord, t) }
    t += len
    return m
  })

  const nowMs = now.getTime()
  const maha = nowMs >= birthMs ? mahadashas.find((m) => within(m, nowMs)) : undefined
  const antar = maha?.antardashas.find((a) => within(a, nowMs))
  const current =
    maha && antar ? { maha: { lord: maha.lord, start: maha.start, end: maha.end }, antar } : null

  return { startLord, balanceYears: (1 - elapsedFrac) * firstYears, mahadashas, current }
}
