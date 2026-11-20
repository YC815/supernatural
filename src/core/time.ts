/**
 * 出生資料正規化：時區、夏令時、真太陽時。純函式，不取現在時間。
 * 時區資料來自執行環境的 Intl（IANA tzdata，含台灣 1945–1979 夏令時）。
 */
import * as Astronomy from 'astronomy-engine'
import type { BirthInput, Gender } from './types'

export interface RawBirth {
  /** 'YYYY-MM-DD'，公曆 */
  date: string
  /** 'HH:mm' 當地鐘面時間；null = 時辰不詳 */
  time: string | null
  latitude: number
  longitude: number
  /** IANA，例 'Asia/Taipei' */
  timezone: string
  gender: Gender
  /** 姓名（選填）；空字串視為沒填 */
  fullName?: string
}

const MINUTE_MS = 60_000
const DAY_MS = 24 * 60 * MINUTE_MS

const LOCAL_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/

const formatters = new Map<string, Intl.DateTimeFormat>()

function formatterFor(timezone: string): Intl.DateTimeFormat {
  let f = formatters.get(timezone)
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      calendar: 'iso8601',
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    })
    formatters.set(timezone, f)
  }
  return f
}

/** 該瞬間在 timezone 的 UTC 偏移（分鐘，含夏令時）。 */
function offsetMinutesAt(instantMs: number, timezone: string): number {
  const parts: Record<string, number> = {}
  for (const p of formatterFor(timezone).formatToParts(new Date(instantMs))) {
    if (p.type !== 'literal') parts[p.type] = Number(p.value)
  }
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  )
  // 去掉毫秒再比較，避免 instantMs 帶毫秒造成偏移出現小數
  return Math.round((asUtc - Math.floor(instantMs / 1000) * 1000) / MINUTE_MS)
}

function pad(n: number, width = 2): string {
  return String(n).padStart(width, '0')
}

/** 把「以 UTC 欄位表示的當地時間」格式化成 'YYYY-MM-DDTHH:mm'。 */
function formatFields(ms: number): string {
  const d = new Date(ms)
  const date = `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
  return `${date}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
}

function parseLocal(localIso: string): number {
  const m = LOCAL_RE.exec(localIso)
  if (!m) throw new Error(`鐘面時間格式錯誤，需為 YYYY-MM-DDTHH:mm：${localIso}`)
  const [y, mo, d, h, mi] = m.slice(1).map(Number)
  const ms = Date.UTC(y, mo - 1, d, h, mi)
  const back = new Date(ms)
  if (back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d || h > 23 || mi > 59) {
    throw new Error(`不存在的日期或時間：${localIso}`)
  }
  return ms
}

/**
 * 鐘面時間 → UTC。
 * 夏令時切換的兩種邊界：
 * - 重複時間（秋季撥回）：取較早的那一個（夏令時側，偏移較大）。
 * - 不存在的時間（春季撥快）：用撥快前的偏移解讀，結果落在撥快後的真實時刻。
 */
export function zonedToUtc(localIso: string, timezone: string): Date {
  const local = parseLocal(localIso)
  const before = offsetMinutesAt(local - DAY_MS, timezone)
  const after = offsetMinutesAt(local + DAY_MS, timezone)
  const candidates = [...new Set([before, after])]
    .map((o) => ({ o, t: local - o * MINUTE_MS }))
    .filter(({ o, t }) => offsetMinutesAt(t, timezone) === o)
    .map(({ t }) => t)
  if (candidates.length === 0) return new Date(local - before * MINUTE_MS)
  return new Date(Math.min(...candidates))
}

/** UTC 瞬間 → timezone 當地鐘面時間（含夏令時），'YYYY-MM-DDTHH:mm'。 */
export function utcToZoned(instant: Date, timezone: string): string {
  const offset = offsetMinutesAt(instant.getTime(), timezone)
  return formatFields(instant.getTime() + offset * MINUTE_MS)
}

/**
 * 該年該時區的標準時偏移（分鐘，不含夏令時）。
 * 取該年每月 1 日與 15 日偏移的最小值：夏令時偏移一律較大，
 * 北半球（年中夏令）與南半球（年初、年底夏令）都適用。
 */
export function standardOffsetMinutes(year: number, timezone: string): number {
  let min = Infinity
  for (let month = 0; month < 12; month++) {
    for (const day of [1, 15]) {
      const t = Date.UTC(year, month, day, 12)
      min = Math.min(min, offsetMinutesAt(t, timezone))
    }
  }
  return min
}

/**
 * 均時差（分鐘）＝ 真太陽時 − 平太陽時。
 * 由 astronomy-engine：格林威治視恆星時 GAST 減太陽（當日春分點）赤經 RA，
 * 得格林威治視太陽時角 H = GAST − RA；視太陽時 = H + 12h；再減 UT 取差並折到 ±12h。
 */
export function equationOfTimeMinutes(instant: Date): number {
  const sun = Astronomy.Equator(
    Astronomy.Body.Sun,
    instant,
    new Astronomy.Observer(0, 0, 0),
    true,
    true,
  )
  const gast = Astronomy.SiderealTime(instant)
  const apparentSolarHours = gast - sun.ra + 12
  const utHours = ((((instant.getTime() % DAY_MS) + DAY_MS) % DAY_MS) / DAY_MS) * 24
  let diff = (apparentSolarHours - utHours) % 24
  if (diff > 12) diff -= 24
  if (diff < -12) diff += 24
  return diff * 60
}

/**
 * 真太陽時 = UTC + 經度×4 分鐘 + 均時差，四捨五入到分鐘。
 * 結果是「當地真太陽時的鐘面」，'YYYY-MM-DDTHH:mm'。
 */
export function trueSolarTime(instant: Date, longitude: number): string {
  const minutes = longitude * 4 + equationOfTimeMinutes(instant)
  const ms = Math.round((instant.getTime() + minutes * MINUTE_MS) / MINUTE_MS) * MINUTE_MS
  return formatFields(ms)
}

/** 出生資料正規化。time 為 null 時以當地 12:00 計算並標 timeKnown: false。 */
export function normalizeBirth(raw: RawBirth): BirthInput {
  const timeKnown = raw.time !== null
  const instant = zonedToUtc(`${raw.date}T${raw.time ?? '12:00'}`, raw.timezone)
  const localYear = Number(utcToZoned(instant, raw.timezone).slice(0, 4))
  const std = standardOffsetMinutes(localYear, raw.timezone)
  return {
    instant: instant.toISOString(),
    localCivil: formatFields(instant.getTime() + std * MINUTE_MS),
    trueSolar: trueSolarTime(instant, raw.longitude),
    timeKnown,
    latitude: raw.latitude,
    longitude: raw.longitude,
    timezone: raw.timezone,
    gender: raw.gender,
    ...(raw.fullName?.trim() ? { fullName: raw.fullName.trim() } : {}),
  }
}
