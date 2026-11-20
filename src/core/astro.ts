/**
 * 西洋占星共用排盤核心（純函式）。natal、horary 兩個 engine 共用。
 *
 * - 行星：astronomy-engine（MIT）。地心視黃經，真黃道、當日分點（tropical）。
 * - 北交點：Meeus《Astronomical Algorithms》第 47 章平均升交點公式。
 * - 宮制：Regiomontanus（Lilly 所用）；緯度超出可計算範圍退回等宮制。
 * - 相位容許度：Lilly《Christian Astrology》(1659) 各行星「Orb」的一半（moiety）相加。
 *   原文：土 9、木 9、火 7、日 15、金 7、水 7、月 12（度）。見 src/data/astro。
 */
import {
  Body,
  Ecliptic,
  EclipticGeoMoon,
  GeoVector,
  MakeTime,
  SiderealTime,
  SunPosition,
  e_tilt,
} from 'astronomy-engine'

export type PlanetId = 'Sun' | 'Moon' | 'Mercury' | 'Venus' | 'Mars' | 'Jupiter' | 'Saturn'
export type PointId = PlanetId | 'NorthNode'

export const PLANETS: readonly PlanetId[] = [
  'Sun',
  'Moon',
  'Mercury',
  'Venus',
  'Mars',
  'Jupiter',
  'Saturn',
]

export const PLANET_ZH: Record<PointId, string> = {
  Sun: '太陽',
  Moon: '月亮',
  Mercury: '水星',
  Venus: '金星',
  Mars: '火星',
  Jupiter: '木星',
  Saturn: '土星',
  NorthNode: '北交點',
}

export const SIGNS = [
  '白羊',
  '金牛',
  '雙子',
  '巨蟹',
  '獅子',
  '處女',
  '天秤',
  '天蠍',
  '射手',
  '摩羯',
  '水瓶',
  '雙魚',
] as const
export type SignName = (typeof SIGNS)[number]

/** 傳統七星的先天尊貴（Lilly essential dignities：domicile／exaltation，另推出 detriment／fall）。 */
export const DOMICILE: Record<PlanetId, readonly SignName[]> = {
  Sun: ['獅子'],
  Moon: ['巨蟹'],
  Mercury: ['雙子', '處女'],
  Venus: ['金牛', '天秤'],
  Mars: ['白羊', '天蠍'],
  Jupiter: ['射手', '雙魚'],
  Saturn: ['摩羯', '水瓶'],
}

export const EXALTATION: Record<PlanetId, SignName> = {
  Sun: '白羊',
  Moon: '金牛',
  Mercury: '處女',
  Venus: '雙魚',
  Mars: '摩羯',
  Jupiter: '巨蟹',
  Saturn: '天秤',
}

/** 星座主星（古典，domicile）。 */
export const SIGN_RULER: Record<SignName, PlanetId> = {
  白羊: 'Mars',
  金牛: 'Venus',
  雙子: 'Mercury',
  巨蟹: 'Moon',
  獅子: 'Sun',
  處女: 'Mercury',
  天秤: 'Venus',
  天蠍: 'Mars',
  射手: 'Jupiter',
  摩羯: 'Saturn',
  水瓶: 'Saturn',
  雙魚: 'Jupiter',
}

/**
 * Lilly 各行星 Orb（度，1659 版各星 [ORB] 段）的一半。
 * 火星原文為 7（moiety 3.5）；日 15、月 12、土 9、木 9、金 7、水 7。
 */
export const MOIETY: Record<PlanetId, number> = {
  Sun: 7.5,
  Moon: 6,
  Mercury: 3.5,
  Venus: 3.5,
  Mars: 3.5,
  Jupiter: 4.5,
  Saturn: 4.5,
}

/** 問題類別 → 主管宮位（natal 與 horary 共用）。 */
export const TOPIC_HOUSE: Record<'感情' | '事業' | '財運' | '健康' | '學業' | '其他', number> = {
  感情: 7,
  事業: 10,
  財運: 2,
  健康: 6,
  學業: 9,
  其他: 1,
}

export type AspectType ='conjunction' | 'sextile' | 'square' | 'trine' | 'opposition'

export const ASPECT_ANGLES: Record<AspectType, number> = {
  conjunction: 0,
  sextile: 60,
  square: 90,
  trine: 120,
  opposition: 180,
}

export const ASPECT_ZH: Record<AspectType, string> = {
  conjunction: '合',
  sextile: '六分',
  square: '四分',
  trine: '三分',
  opposition: '對分',
}

/** 每個相位的兩側（合、對分只有一側）：offset = 相位角 × 方向。 */
const ASPECT_SIDES: readonly { type: AspectType; offset: number }[] = (
  Object.keys(ASPECT_ANGLES) as AspectType[]
).flatMap((type) => {
  const angle = ASPECT_ANGLES[type]
  return angle === 0 || angle === 180
    ? [{ type, offset: angle }]
    : [
        { type, offset: angle },
        { type, offset: -angle },
      ]
})

export type HouseSystem = 'Regiomontanus' | 'Equal'

export interface Dignity {
  domicile: boolean
  exaltation: boolean
  detriment: boolean
  fall: boolean
}

export interface BodyPosition {
  /** 黃經 0–360 */
  longitude: number
  /** 黃緯（北交點為 0） */
  latitude: number
  /** 黃經日速度（度／日），負為逆行 */
  speed: number
  retrograde: boolean
  sign: SignName
  /** 座內度數 0–30 */
  degree: number
  /** 所在宮 1–12 */
  house: number
  /** 七星才有；北交點為 null */
  dignity: Dignity | null
}

export interface AnglePoint {
  longitude: number
  sign: SignName
  degree: number
}

export interface Aspect {
  /** 兩星依 PLANETS 順序，a 先於 b */
  a: PlanetId
  b: PlanetId
  type: AspectType
  /** 距離精確相位的度數（絕對值） */
  orb: number
  /** 兩星 moiety 相加的容許度 */
  maxOrb: number
  /** true = 入相位（逼近精確），false = 出相位 */
  applying: boolean
}

export interface AstroChart {
  instant: string
  latitude: number
  longitude: number
  houseSystem: HouseSystem
  /** 真黃赤交角（度） */
  obliquity: number
  /** 地方恆星時對應的赤經（RAMC，度） */
  ramc: number
  bodies: Record<PointId, BodyPosition>
  asc: AnglePoint
  mc: AnglePoint
  /** 十二宮頭黃經，cusps[0] = 1 宮頭 */
  cusps: number[]
  aspects: Aspect[]
  /** 月亮空亡：離開目前星座前不再與任何行星形成托勒密相位 */
  voidOfCourse: boolean
  moonNextAspect: MoonAspect | null
}

export interface MoonAspect {
  planet: PlanetId
  type: AspectType
  /** 精確相位時刻（UTC ISO，由 1 小時步長線性內插，誤差約數分鐘） */
  exactAt: string
  /** 精確前月亮已離開目前星座 */
  inNextSign: boolean
}

const RAD = Math.PI / 180
const DEG = 180 / Math.PI

export function norm360(x: number): number {
  const r = x % 360
  return r < 0 ? r + 360 : r
}

/** 正規化到 (-180, 180]。 */
export function norm180(x: number): number {
  const r = norm360(x)
  return r > 180 ? r - 360 : r
}

export function signOf(longitude: number): SignName {
  return SIGNS[Math.floor(norm360(longitude) / 30)]
}

export function degreeInSign(longitude: number): number {
  return norm360(longitude) % 30
}

function anglePoint(longitude: number): AnglePoint {
  const lon = norm360(longitude)
  return { longitude: lon, sign: signOf(lon), degree: degreeInSign(lon) }
}

const BODY_OF: Record<Exclude<PlanetId, 'Sun' | 'Moon'>, Body> = {
  Mercury: Body.Mercury,
  Venus: Body.Venus,
  Mars: Body.Mars,
  Jupiter: Body.Jupiter,
  Saturn: Body.Saturn,
}

interface LonLat {
  lon: number
  lat: number
}

/** 地心視黃經／黃緯（真黃道、當日分點）。 */
function eclipticOf(planet: PlanetId, date: Date): LonLat {
  if (planet === 'Sun') {
    const s = SunPosition(date)
    return { lon: norm360(s.elon), lat: s.elat }
  }
  if (planet === 'Moon') {
    const m = EclipticGeoMoon(date)
    return { lon: norm360(m.lon), lat: m.lat }
  }
  const e = Ecliptic(GeoVector(BODY_OF[planet], date, true))
  return { lon: norm360(e.elon), lat: e.elat }
}

/** 平均升交點黃經（Meeus 第 47 章）。 */
export function meanNorthNode(date: Date): number {
  const T = MakeTime(date).tt / 36525
  return norm360(
    125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + (T * T * T) / 467441 - (T * T * T * T) / 60616000,
  )
}

/** 黃經日速度（度／日）：前後各 0.5 日的差分。 */
function speedOf(planet: PlanetId, date: Date): number {
  const h = 0.5 * 86400000
  const a = eclipticOf(planet, new Date(date.getTime() - h)).lon
  const b = eclipticOf(planet, new Date(date.getTime() + h)).lon
  return norm180(b - a)
}

/** 黃道點在 (RAMC, 黃赤交角, 緯度) 下的 ASC 公式；Regiomontanus 宮頭借用。 */
function ascFormula(ramc: number, eps: number, phi: number): number {
  const r = ramc * RAD
  const e = eps * RAD
  return norm360(
    Math.atan2(Math.cos(r), -(Math.sin(r) * Math.cos(e) + Math.tan(phi * RAD) * Math.sin(e))) * DEG,
  )
}

export function midheaven(ramc: number, eps: number): number {
  const r = ramc * RAD
  return norm360(Math.atan2(Math.sin(r), Math.cos(r) * Math.cos(eps * RAD)) * DEG)
}

/**
 * Regiomontanus 宮頭。offset = 宮頭赤道點與 MC 的赤經差（11:30、12:60、1:90、2:120、3:150）；
 * 宮圈極高 φ' = atan(tan φ · sin offset)，赤經取 RAMC + offset − 90，代入 ASC 公式。
 */
function regiomontanusCusp(ramc: number, eps: number, phi: number, offset: number): number {
  const phiH = Math.atan(Math.tan(phi * RAD) * Math.sin(offset * RAD)) * DEG
  return ascFormula(ramc + offset - 90, eps, phiH)
}

/** Regiomontanus 在黃道傾斜極圈內無解（ASC 與黃道不再唯一）。 */
export function regiomontanusUsable(latitude: number, obliquity: number): boolean {
  return Math.abs(latitude) < 90 - obliquity - 0.5
}

export function computeCusps(
  ramc: number,
  eps: number,
  latitude: number,
): { cusps: number[]; houseSystem: HouseSystem } {
  const asc = ascFormula(ramc, eps, latitude)
  if (!regiomontanusUsable(latitude, eps)) {
    return {
      cusps: Array.from({ length: 12 }, (_, i) => norm360(asc + 30 * i)),
      houseSystem: 'Equal',
    }
  }
  const mc = midheaven(ramc, eps)
  const c11 = regiomontanusCusp(ramc, eps, latitude, 30)
  const c12 = regiomontanusCusp(ramc, eps, latitude, 60)
  const c2 = regiomontanusCusp(ramc, eps, latitude, 120)
  const c3 = regiomontanusCusp(ramc, eps, latitude, 150)
  const first6 = [asc, c2, c3, norm360(mc + 180), norm360(c11 + 180), norm360(c12 + 180)]
  const upper = [norm360(asc + 180), norm360(c2 + 180), norm360(c3 + 180), mc, c11, c12]
  return { cusps: [...first6, ...upper], houseSystem: 'Regiomontanus' }
}

/** 黃經落在哪一宮（1–12）。 */
export function houseOf(longitude: number, cusps: readonly number[]): number {
  for (let i = 0; i < 12; i++) {
    const start = cusps[i]
    const span = norm360(cusps[(i + 1) % 12] - start)
    if (norm360(longitude - start) < span) return i + 1
  }
  return 12
}

function dignityOf(planet: PlanetId, sign: SignName): Dignity {
  const domicile = DOMICILE[planet]
  const detrimentSigns = domicile.map((s) => SIGNS[(SIGNS.indexOf(s) + 6) % 12])
  const fallSign = SIGNS[(SIGNS.indexOf(EXALTATION[planet]) + 6) % 12]
  return {
    domicile: domicile.includes(sign),
    exaltation: EXALTATION[planet] === sign,
    detriment: detrimentSigns.includes(sign),
    fall: fallSign === sign,
  }
}

function aspectsBetween(
  a: PlanetId,
  b: PlanetId,
  lonA: number,
  lonB: number,
  speedA: number,
  speedB: number,
): Aspect[] {
  const maxOrb = MOIETY[a] + MOIETY[b]
  const d = norm360(lonB - lonA)
  const rate = speedB - speedA
  const found: Aspect[] = []
  for (const { type, offset } of ASPECT_SIDES) {
    const g = norm180(d - offset)
    if (Math.abs(g) > maxOrb) continue
    found.push({ a, b, type, orb: Math.abs(g), maxOrb, applying: g * rate < 0 })
  }
  return found
}

/** 月亮在 instant 之後的下一個托勒密相位（1 小時步長）；同時判斷空亡。 */
export function scanMoon(instant: Date): { next: MoonAspect | null; voidOfCourse: boolean } {
  const STEP = 3600000
  const LIMIT_HOURS = 24 * 15
  const others = PLANETS.filter((p) => p !== 'Moon')
  const t0 = instant.getTime()
  const moonStart = eclipticOf('Moon', instant).lon
  const startSign = Math.floor(moonStart / 30)
  let prevMoon = moonStart
  let prevOthers = others.map((p) => eclipticOf(p, instant).lon)
  let exitedAt: number | null = null

  for (let h = 1; h <= LIMIT_HOURS; h++) {
    const t = t0 + h * STEP
    const date = new Date(t)
    const moon = eclipticOf('Moon', date).lon
    const curOthers = others.map((p) => eclipticOf(p, date).lon)
    if (exitedAt === null && Math.floor(moon / 30) !== startSign) {
      const frac = norm360(startSign * 30 + 30 - prevMoon) / norm180(moon - prevMoon)
      exitedAt = t - STEP + frac * STEP
    }
    const hit = firstCrossing(others, prevMoon, moon, prevOthers, curOthers)
    if (hit) {
      const exactMs = t - STEP + hit.frac * STEP
      const inNextSign = exitedAt !== null && exactMs > exitedAt
      return {
        next: {
          planet: hit.planet,
          type: hit.type,
          exactAt: new Date(exactMs).toISOString(),
          inNextSign,
        },
        voidOfCourse: inNextSign,
      }
    }
    prevMoon = moon
    prevOthers = curOthers
  }
  return { next: null, voidOfCourse: true }
}

interface Crossing {
  planet: PlanetId
  type: AspectType
  frac: number
}

/** 一個步長內，月亮與各星之間最早的精確相位。 */
function firstCrossing(
  others: readonly PlanetId[],
  moon0: number,
  moon1: number,
  lons0: readonly number[],
  lons1: readonly number[],
): Crossing | null {
  let best: Crossing | null = null
  others.forEach((planet, i) => {
    const d0 = norm360(moon0 - lons0[i])
    const d1 = norm360(moon1 - lons1[i])
    for (const { type, offset } of ASPECT_SIDES) {
      const g0 = norm180(d0 - offset)
      const g1 = norm180(d1 - offset)
      // 月亮恆快於其他行星，g 由負轉正；g1 - g0 過大代表跨 ±180 的繞圈
      if (!(g0 < 0 && g1 >= 0) || g1 - g0 > 90) continue
      const frac = -g0 / (g1 - g0)
      if (!best || frac < best.frac) best = { planet, type, frac }
    }
  })
  return best
}

export function computeChart(instant: Date, latitude: number, longitude: number): AstroChart {
  const time = MakeTime(instant)
  const eps = e_tilt(time).tobl
  const ramc = norm360(SiderealTime(instant) * 15 + longitude)
  const { cusps, houseSystem } = computeCusps(ramc, eps, latitude)

  const ecl = {} as Record<PlanetId, LonLat>
  const speeds = {} as Record<PlanetId, number>
  for (const p of PLANETS) {
    ecl[p] = eclipticOf(p, instant)
    speeds[p] = speedOf(p, instant)
  }

  const bodies = {} as Record<PointId, BodyPosition>
  const place = (id: PointId, lon: number, lat: number, speed: number, retro: boolean, planet?: PlanetId) => {
    const sign = signOf(lon)
    bodies[id] = {
      longitude: lon,
      latitude: lat,
      speed,
      retrograde: retro,
      sign,
      degree: degreeInSign(lon),
      house: houseOf(lon, cusps),
      dignity: planet ? dignityOf(planet, sign) : null,
    }
  }
  for (const p of PLANETS) place(p, ecl[p].lon, ecl[p].lat, speeds[p], speeds[p] < 0, p)
  // 平均交點恆逆行，速度約 -0.053 度／日
  place('NorthNode', meanNorthNode(instant), 0, -0.0529539, true)

  const aspects: Aspect[] = []
  PLANETS.forEach((a, i) => {
    for (const b of PLANETS.slice(i + 1)) {
      aspects.push(...aspectsBetween(a, b, ecl[a].lon, ecl[b].lon, speeds[a], speeds[b]))
    }
  })

  const moon = scanMoon(instant)

  return {
    instant: instant.toISOString(),
    latitude,
    longitude,
    houseSystem,
    obliquity: eps,
    ramc,
    bodies,
    asc: anglePoint(cusps[0]),
    mc: anglePoint(midheaven(ramc, eps)),
    cusps,
    aspects,
    voidOfCourse: moon.voidOfCourse,
    moonNextAspect: moon.next,
  }
}
