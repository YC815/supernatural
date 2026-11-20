/**
 * 吠陀占星的恆星黃道換算（純函式）。
 *
 * 回歸黃經由 src/core/astro 的 computeChart 取得（astronomy-engine，真黃道、當日真分點）。
 * 恆星黃經 = 回歸黃經 − 黃經章動 Δψ − Lahiri 平均歲差（mean ayanamsa）。
 *
 * Lahiri ayanamsa 定義：印度曆法改革委員會（Calendar Reform Committee, 1955），
 * 以 1956-03-21 00:00 TT（JD 2435553.5）真歲差 23°15'00.658" 為基準；
 * 扣除當時章動 0.004658035° 得平均值 23.245524743°（Swiss Ephemeris 文件 §2.7.2，SE_SIDM_LAHIRI 同值）。
 * 之後隨黃經總歲差累加：p_A = 5029.0966″T + 1.11113″T² − 0.000006″T³
 * （Lieske et al. 1977, A&A 58, 1；IAU 1976 歲差，T 為自 J2000.0 TT 起算的儒略世紀）。
 */
import { MakeTime, e_tilt } from 'astronomy-engine'
import { norm360 } from '@/core/astro'

const LAHIRI_T0_JD = 2435553.5
const LAHIRI_T0_MEAN = 23.245524743
const J2000_JD = 2451545.0

/** IAU 1976 黃經總歲差（角秒），T 為 J2000 起算儒略世紀。 */
function generalPrecession(T: number): number {
  return 5029.0966 * T + 1.11113 * T * T - 0.000006 * T * T * T
}

function centuriesTT(date: Date): number {
  return MakeTime(date).tt / 36525
}

/** Lahiri 平均歲差（度，不含章動）。 */
export function lahiriAyanamsa(date: Date): number {
  const T = centuriesTT(date)
  const T0 = (LAHIRI_T0_JD - J2000_JD) / 36525
  return LAHIRI_T0_MEAN + (generalPrecession(T) - generalPrecession(T0)) / 3600
}

/** 黃經章動 Δψ（度）。 */
export function nutationLongitude(date: Date): number {
  return e_tilt(MakeTime(date)).dpsi / 3600
}

/** 真分點回歸黃經 → 恆星黃經。 */
export function toSiderealTrue(tropicalTrue: number, date: Date): number {
  return norm360(tropicalTrue - nutationLongitude(date) - lahiriAyanamsa(date))
}

/** 平分點回歸黃經（如平均交點）→ 恆星黃經。 */
export function toSiderealMean(tropicalMean: number, date: Date): number {
  return norm360(tropicalMean - lahiriAyanamsa(date))
}
