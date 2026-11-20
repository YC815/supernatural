/** 個人檔案表單的純邏輯：曆法轉換、驗證規則、草稿 → RawBirth、正規化預覽文字。不依賴 React。 */
import { Lunar, LunarYear, Solar } from 'lunar-javascript'
import { normalizeBirth } from '@/core/time'
import type { RawBirth } from '@/core/time'
import type { BirthInput, Gender } from '@/core/types'

export type Calendar = 'solar' | 'lunar'

export interface ProfileDraft {
  /** 選填 */
  name: string
  /** 使用者輸入；date 一律是轉換後的公曆 */
  raw: RawBirth & { city: string; calendar: Calendar }
  /** normalizeBirth 的結果 */
  birth: BirthInput
}

export type PlaceMode = 'search' | 'manual'

export interface CityPick {
  name: string
  nameEn: string
  latitude: number
  longitude: number
  timezone: string
}

/** 表單欄位的原始字串狀態，驗證與轉換都只看這個。 */
export interface FormFields {
  name: string
  calendar: Calendar
  year: string
  month: string
  day: string
  leap: boolean
  hour: string
  minute: string
  timeUnknown: boolean
  placeMode: PlaceMode
  city: CityPick | null
  latitude: string
  longitude: string
  timezone: string
  gender: Gender | null
  /** 姓名學用的完整姓名（選填，與檔案名稱分開） */
  fullName: string
}

export const MIN_YEAR = 1900
export const MAX_YEAR = 2100

export const MANUAL_CITY_LABEL = '手動輸入'

const pad = (n: number, w = 2) => String(n).padStart(w, '0')
const INT_RE = /^\d+$/

/** 純數字字串 → 整數；空字串或含非數字回傳 null。 */
function toInt(s: string): number | null {
  return INT_RE.test(s.trim()) ? Number(s.trim()) : null
}

function daysInSolarMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate()
}

// ---------- 日期 ----------

export type DateResult = { ok: true; date: string } | { ok: false; error: string }

const fail = (error: string): DateResult => ({ ok: false, error })

type Ints = [number | null, number | null, number | null]

function checkRange([y, m, d]: Ints, maxDay: number): string | null {
  if (y === null || m === null || d === null) return '請填年、月、日（數字）'
  if (y < MIN_YEAR || y > MAX_YEAR) return `年份需在 ${MIN_YEAR}–${MAX_YEAR} 之間`
  if (m < 1 || m > 12) return '月份需在 1–12 之間'
  if (d < 1 || d > maxDay) return `日需在 1–${maxDay} 之間`
  return null
}

export function solarToDate(ys: string, ms: string, ds: string): DateResult {
  const ints: Ints = [toInt(ys), toInt(ms), toInt(ds)]
  const rangeError = checkRange(ints, 31)
  if (rangeError) return fail(rangeError)
  const [y, m, d] = ints as [number, number, number]
  const last = daysInSolarMonth(y, m)
  if (d > last) return fail(`${y} 年 ${m} 月只有 ${last} 天，沒有 ${d} 日`)
  return { ok: true, date: `${pad(y, 4)}-${pad(m)}-${pad(d)}` }
}

/** 農曆 → 公曆。lunar-javascript 不驗證輸入（超出的日會往後滾），所以轉回農曆比對。 */
export function lunarToDate(ys: string, ms: string, ds: string, leap: boolean): DateResult {
  const ints: Ints = [toInt(ys), toInt(ms), toInt(ds)]
  const rangeError = checkRange(ints, 30)
  if (rangeError) return fail(rangeError)
  const [y, m, d] = ints as [number, number, number]
  if (leap && LunarYear.fromYear(y).getLeapMonth() !== m) {
    return fail(`農曆 ${y} 年沒有閏 ${m} 月`)
  }
  const signed = leap ? -m : m
  const missing = fail(`農曆 ${y} 年${leap ? '閏' : ''} ${m} 月沒有 ${d} 日`)
  let solar: Solar
  try {
    solar = Lunar.fromYmd(y, signed, d).getSolar()
  } catch {
    // 小月（29 天）的三十日：函式庫會丟錯
    return missing
  }
  const back = solar.getLunar()
  if (back.getYear() !== y || back.getMonth() !== signed || back.getDay() !== d) return missing
  return { ok: true, date: `${pad(solar.getYear(), 4)}-${pad(solar.getMonth())}-${pad(solar.getDay())}` }
}

export function resolveDate(f: Pick<FormFields, 'calendar' | 'year' | 'month' | 'day' | 'leap'>): DateResult {
  return f.calendar === 'lunar'
    ? lunarToDate(f.year, f.month, f.day, f.leap)
    : solarToDate(f.year, f.month, f.day)
}

export interface DateFields {
  year: string
  month: string
  day: string
  leap: boolean
}

/** 公曆 'YYYY-MM-DD' → 農曆欄位（閏月為 leap: true）。 */
export function solarToLunarFields(date: string): DateFields {
  const [y, m, d] = date.split('-').map(Number)
  const l = Solar.fromYmd(y, m, d).getLunar()
  return {
    year: String(l.getYear()),
    month: String(Math.abs(l.getMonth())),
    day: String(l.getDay()),
    leap: l.getMonth() < 0,
  }
}

export function dateToSolarFields(date: string): DateFields {
  const [y, m, d] = date.split('-').map(Number)
  return { year: String(y), month: String(m), day: String(d), leap: false }
}

/** 切換曆法時，把目前合法的日期換算到另一種曆法；不合法就保留原欄位。 */
export function switchCalendar(f: FormFields, next: Calendar): FormFields {
  if (f.calendar === next) return f
  const current = resolveDate(f)
  if (!current.ok) return { ...f, calendar: next, leap: false }
  const fields = next === 'lunar' ? solarToLunarFields(current.date) : dateToSolarFields(current.date)
  return { ...f, ...fields, calendar: next }
}

// ---------- 驗證規則（資料表） ----------

export type FieldKey = 'date' | 'time' | 'city' | 'latitude' | 'longitude' | 'timezone' | 'gender'

interface Rule {
  /** 輸入到可以即時判斷了嗎（沒到就不要在使用者還在打字時罵人） */
  ready(f: FormFields): boolean
  /** 錯誤訊息；合法回傳 null */
  check(f: FormFields): string | null
  /** 只在這個條件下才適用 */
  applies(f: FormFields): boolean
}

function numberInRange(s: string, min: number, max: number, label: string): string | null {
  const n = s.trim() === '' ? NaN : Number(s)
  if (!Number.isFinite(n)) return `請輸入${label}（數字）`
  return n < min || n > max ? `${label}需在 ${min} 到 ${max} 之間` : null
}

export function isValidTimezone(tz: string): boolean {
  if (tz.trim() === '') return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

const always = () => true
const never = () => false
const isManual = (f: FormFields) => f.placeMode === 'manual'
const filled = (s: string) => s.trim() !== ''

export const RULES: Record<FieldKey, Rule> = {
  date: {
    applies: always,
    ready: (f) => [f.year, f.month, f.day].every(filled),
    check: (f) => {
      const r = resolveDate(f)
      return r.ok ? null : r.error
    },
  },
  time: {
    applies: (f) => !f.timeUnknown,
    ready: (f) => filled(f.hour) && filled(f.minute),
    check: (f) => {
      const [h, m] = [toInt(f.hour), toInt(f.minute)]
      if (h === null || m === null) return '請填時與分（數字），或勾選「時辰不詳」'
      if (h > 23) return '時需在 0–23 之間（24 小時制）'
      if (m > 59) return '分需在 0–59 之間'
      return null
    },
  },
  city: {
    applies: (f) => !isManual(f),
    ready: never,
    check: (f) => (f.city ? null : '請搜尋並選擇出生城市，或改用手動輸入'),
  },
  latitude: {
    applies: isManual,
    ready: (f) => filled(f.latitude),
    check: (f) => numberInRange(f.latitude, -90, 90, '緯度'),
  },
  longitude: {
    applies: isManual,
    ready: (f) => filled(f.longitude),
    check: (f) => numberInRange(f.longitude, -180, 180, '經度'),
  },
  timezone: {
    applies: isManual,
    ready: (f) => filled(f.timezone),
    check: (f) => (isValidTimezone(f.timezone) ? null : '請從清單選擇有效的 IANA 時區，例如 Asia/Taipei'),
  },
  gender: {
    applies: always,
    ready: never,
    check: (f) => (f.gender ? null : '請選擇男或女'),
  },
}

/** 欄位在畫面上的順序，送出失敗時焦點移到第一個。 */
export const FIELD_ORDER: FieldKey[] = ['date', 'time', 'city', 'latitude', 'longitude', 'timezone', 'gender']

export type Errors = Partial<Record<FieldKey, string>>

function ruleError(f: FormFields, key: FieldKey): string | null {
  const rule = RULES[key]
  return rule.applies(f) ? rule.check(f) : null
}

/** 全部欄位的錯誤（含尚未到可判斷時機的）。 */
export function validate(f: FormFields): Errors {
  const errors: Errors = {}
  for (const key of FIELD_ORDER) {
    const msg = ruleError(f, key)
    if (msg) errors[key] = msg
  }
  return errors
}

/** 即時顯示用：只有「輸入完整」或「已送出」才顯示。 */
export function visibleError(
  f: FormFields,
  key: FieldKey,
  errors: Errors,
  submitted: boolean,
  touched: boolean,
): string | null {
  const msg = errors[key]
  if (!msg) return null
  if (submitted) return msg
  return touched && RULES[key].ready(f) ? msg : null
}

// ---------- 草稿 → RawBirth ----------

export interface Place {
  city: string
  latitude: number
  longitude: number
  timezone: string
}

export function resolvePlace(f: FormFields): Place | null {
  if (!isManual(f)) {
    return f.city
      ? { city: f.city.name, latitude: f.city.latitude, longitude: f.city.longitude, timezone: f.city.timezone }
      : null
  }
  const bad = (['latitude', 'longitude', 'timezone'] as const).some((k) => ruleError(f, k))
  if (bad) return null
  return {
    city: MANUAL_CITY_LABEL,
    latitude: Number(f.latitude),
    longitude: Number(f.longitude),
    timezone: f.timezone.trim(),
  }
}

/** 日期、時間、地點都合法才回傳；預覽時性別可缺（用 genderFallback 補）。 */
export function toRawBirth(f: FormFields, genderFallback?: Gender): ProfileDraft['raw'] | null {
  const date = resolveDate(f)
  const place = resolvePlace(f)
  const gender = f.gender ?? genderFallback
  if (!date.ok || !place || !gender || ruleError(f, 'time')) return null
  return {
    date: date.date,
    time: f.timeUnknown ? null : `${pad(Number(f.hour))}:${pad(Number(f.minute))}`,
    latitude: place.latitude,
    longitude: place.longitude,
    timezone: place.timezone,
    gender,
    ...(f.fullName.trim() ? { fullName: f.fullName.trim() } : {}),
    city: place.city,
    calendar: f.calendar,
  }
}

export type PreviewResult = { ok: true; birth: BirthInput } | { ok: false; error: string }

/** normalizeBirth 會丟錯（時區無效、不存在的時間…），在這裡接住。 */
export function previewBirth(raw: RawBirth): PreviewResult {
  try {
    return { ok: true, birth: normalizeBirth(raw) }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : '無法換算出生時間' }
  }
}

function toRawBirthOnly(raw: ProfileDraft['raw']): RawBirth {
  return {
    date: raw.date,
    time: raw.time,
    latitude: raw.latitude,
    longitude: raw.longitude,
    timezone: raw.timezone,
    gender: raw.gender,
    ...(raw.fullName ? { fullName: raw.fullName } : {}),
  }
}

/** 送出：驗證 → RawBirth → normalizeBirth。 */
export function buildDraft(f: FormFields): { ok: true; draft: ProfileDraft } | { ok: false; error: string } {
  const raw = toRawBirth(f)
  if (!raw) return { ok: false, error: '表單還有欄位需要修正' }
  const result = previewBirth(toRawBirthOnly(raw))
  if (!result.ok) return result
  return { ok: true, draft: { name: f.name.trim(), raw, birth: result.birth } }
}

// ---------- 預覽文字 ----------

const minutesBetween = (a: string, b: string) => (Date.parse(`${a}:00Z`) - Date.parse(`${b}:00Z`)) / 60_000

function spanText(minutes: number): string {
  const n = Math.abs(minutes)
  return n % 60 === 0 ? `${n / 60} 小時` : `${n} 分鐘`
}

/** 'YYYY-MM-DDTHH:mm' → 'YYYY-MM-DD HH:mm' */
export const showLocal = (iso: string) => iso.replace('T', ' ')

export interface Preview {
  timeKnown: boolean
  /** 使用者輸入的鐘面時間 */
  clock: string
  civil: string
  /** 夏令時說明；沒有夏令時為 null */
  dst: string | null
  trueSolar: string
  /** 真太陽時與鐘面時間的差，例：「比鐘面時間快 6 分鐘」 */
  solarDiff: string
}

export function describePreview(raw: RawBirth, birth: BirthInput): Preview {
  const clock = `${raw.date}T${raw.time ?? '12:00'}`
  const dstMinutes = minutesBetween(clock, birth.localCivil)
  const diff = minutesBetween(birth.trueSolar, clock)
  const solarDiff = diff === 0 ? '與鐘面時間相同' : `比鐘面時間${diff > 0 ? '快' : '慢'} ${spanText(diff)}`
  return {
    timeKnown: birth.timeKnown,
    clock,
    civil: birth.localCivil,
    dst: birth.timeKnown && dstMinutes !== 0 ? `當時實施夏令時，已扣回 ${spanText(dstMinutes)}` : null,
    trueSolar: birth.trueSolar,
    solarDiff,
  }
}

/** 經緯度顯示：北緯／南緯、東經／西經。 */
export function formatCoords(latitude: number, longitude: number): string {
  const lat = `${latitude >= 0 ? '北緯' : '南緯'} ${Math.abs(latitude).toFixed(2)}°`
  const lon = `${longitude >= 0 ? '東經' : '西經'} ${Math.abs(longitude).toFixed(2)}°`
  return `${lat}　${lon}`
}

// ---------- 初始值 ----------

export const emptyFields: FormFields = {
  name: '',
  calendar: 'solar',
  year: '',
  month: '',
  day: '',
  leap: false,
  hour: '',
  minute: '',
  timeUnknown: false,
  placeMode: 'search',
  city: null,
  latitude: '',
  longitude: '',
  timezone: '',
  gender: null,
  fullName: '',
}

/** 由既有草稿還原表單欄位（農曆草稿的 date 是公曆，要轉回農曆顯示）。 */
export function fieldsFromDraft(d: ProfileDraft): FormFields {
  const { raw } = d
  const dateFields = raw.calendar === 'lunar' ? solarToLunarFields(raw.date) : dateToSolarFields(raw.date)
  const [hour = '', minute = ''] = raw.time ? raw.time.split(':').map((s) => String(Number(s))) : []
  const manual = raw.city === MANUAL_CITY_LABEL
  return {
    ...emptyFields,
    ...dateFields,
    name: d.name,
    calendar: raw.calendar,
    hour,
    minute,
    timeUnknown: raw.time === null,
    placeMode: manual ? 'manual' : 'search',
    city: manual
      ? null
      : { name: raw.city, nameEn: '', latitude: raw.latitude, longitude: raw.longitude, timezone: raw.timezone },
    latitude: manual ? String(raw.latitude) : '',
    longitude: manual ? String(raw.longitude) : '',
    timezone: manual ? raw.timezone : '',
    gender: raw.gender,
    fullName: raw.fullName ?? '',
  }
}
