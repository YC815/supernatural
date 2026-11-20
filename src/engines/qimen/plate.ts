/**
 * 時家奇門轉盤的純排盤：給定陰陽遁、局數、時辰干支，排出地盤、天盤、九星、八門、八神。
 * 規則出處：《奇門遁甲統宗》卷一「陰陽二遁順逆起例」、卷二「以旬首取符使法」「值符加時干法」
 * 「值使加時支法」「小值符加大值符法」；《煙波釣叟歌》「值符常遣加時干，值使順逆遁宮去」。
 */

export type Stem = '甲' | '乙' | '丙' | '丁' | '戊' | '己' | '庚' | '辛' | '壬' | '癸'
export type Branch = '子' | '丑' | '寅' | '卯' | '辰' | '巳' | '午' | '未' | '申' | '酉' | '戌' | '亥'
export type Star = '天蓬' | '天芮' | '天沖' | '天輔' | '天禽' | '天心' | '天柱' | '天任' | '天英'
export type Door = '休門' | '生門' | '傷門' | '杜門' | '景門' | '死門' | '驚門' | '開門'
export type God = '值符' | '螣蛇' | '太陰' | '六合' | '白虎' | '玄武' | '九地' | '九天'
export type Dun = '陽' | '陰'
/** 洛書九宮 1–9 */
export type PalaceNo = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9

export interface QimenPalace {
  palace: PalaceNo
  gua: string
  /** 地盤干；坤二宮另含中五寄干 */
  earth: Stem[]
  /** 天盤干；天芮所到之宮另含中五寄干。中五宮為空陣列 */
  heaven: Stem[]
  /** 天芮所到之宮為 ['天芮', '天禽']；中五宮為空陣列 */
  stars: Star[]
  door: Door | null
  god: God | null
}

export interface QimenPlate {
  dun: Dun
  ju: number
  hour: string
  /** 旬首，例：'甲子' */
  xunShou: string
  /** 旬首所遁之儀，例：'戊' */
  xunYi: Stem
  zhiFu: Star
  /** 值符星所到之宮（天盤） */
  zhiFuPalace: PalaceNo
  zhiShi: Door
  /** 值使門所到之宮（人盤） */
  zhiShiPalace: PalaceNo
  /** index 0 = 一宮 … index 8 = 九宮 */
  palaces: QimenPalace[]
}

export const STEMS: readonly Stem[] = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']
export const BRANCHES: readonly Branch[] = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']

const GUA = ['坎', '坤', '震', '巽', '中', '乾', '兌', '艮', '離']

/** 外八宮順時針（坎→艮→震→巽→離→坤→兌→乾）；轉盤星、門、神都沿此環轉。 */
export const RING: readonly PalaceNo[] = [1, 8, 3, 4, 9, 2, 7, 6]

/** 原始盤：九星、八門本位（index = 宮 - 1）。中五天禽寄坤、死門代中五。 */
const HOME_STAR: readonly Star[] = ['天蓬', '天芮', '天沖', '天輔', '天禽', '天心', '天柱', '天任', '天英']
const HOME_DOOR: readonly (Door | null)[] = ['休門', '死門', '傷門', '杜門', null, '開門', '驚門', '生門', '景門']

/** 六儀三奇布地盤的順序 */
const YI_QI: readonly Stem[] = ['戊', '己', '庚', '辛', '壬', '癸', '丁', '丙', '乙']

/** 六甲遁於六儀：甲子戊、甲戌己、甲申庚、甲午辛、甲辰壬、甲寅癸 */
const XUN_YI: Record<string, Stem> = { 甲子: '戊', 甲戌: '己', 甲申: '庚', 甲午: '辛', 甲辰: '壬', 甲寅: '癸' }

const GODS: readonly God[] = ['值符', '螣蛇', '太陰', '六合', '白虎', '玄武', '九地', '九天']

/** 中五寄坤二 */
function outer(p: number): PalaceNo {
  return (p === 5 ? 2 : p) as PalaceNo
}

/** 九宮依數序走 steps 步（陽順陰逆），經過中五。 */
function walk(start: number, steps: number, dun: Dun): PalaceNo {
  const d = dun === '陽' ? steps : -steps
  return ((((start - 1 + d) % 9) + 9) % 9 + 1) as PalaceNo
}

/** 干支 → 六十甲子序（甲子 0 … 癸亥 59） */
export function ganzhiIndex(gz: string): number {
  const s = STEMS.indexOf(gz[0] as Stem)
  const b = BRANCHES.indexOf(gz[1] as Branch)
  if (s < 0 || b < 0 || s % 2 !== b % 2) throw new Error(`不是干支：${gz}`)
  return (((6 * s - 5 * b) % 60) + 60) % 60
}

export function ganzhiAt(index: number): string {
  return STEMS[index % 10] + BRANCHES[index % 12]
}

/** 時辰所在旬的旬首，例：'丁卯' → '甲子' */
export function xunShouOf(gz: string): string {
  const i = ganzhiIndex(gz)
  return ganzhiAt(i - (i % 10))
}

/** 地盤：index = 宮 - 1；中五干同時寄坤二。 */
function earthPlate(dun: Dun, ju: number): Stem[] {
  const plate: Stem[] = new Array(9)
  YI_QI.forEach((stem, i) => {
    plate[walk(ju, i, dun) - 1] = stem
  })
  return plate
}

/** 在外八宮找某干所在宮（中五干算在坤二）。 */
function palaceOfStem(earth: readonly Stem[], stem: Stem): PalaceNo {
  const i = earth.indexOf(stem)
  if (i < 0) throw new Error(`地盤無此干：${stem}`)
  return outer(i + 1)
}

/** 依環位移：from 宮移到 to 宮時，各外宮對應的新位置。 */
function rotation(from: PalaceNo, to: PalaceNo): (p: PalaceNo) => PalaceNo {
  const shift = RING.indexOf(to) - RING.indexOf(from)
  return (p) => RING[(RING.indexOf(p) + shift + 8) % 8]
}

export function plateFromJu(dun: Dun, ju: number, hour: string): QimenPlate {
  if (!Number.isInteger(ju) || ju < 1 || ju > 9) throw new Error(`局數不對：${ju}`)
  const earth = earthPlate(dun, ju)
  const earthOf = (p: PalaceNo): Stem[] => (p === 2 ? [earth[1], earth[4]] : [earth[p - 1]])

  const xunShou = xunShouOf(hour)
  const xunYi = XUN_YI[xunShou]
  const xunHome = earth.indexOf(xunYi) + 1
  const fuFrom = outer(xunHome)
  const zhiFu = HOME_STAR[xunHome - 1]
  const zhiShi = HOME_DOOR[fuFrom - 1] as Door

  // 值符加時干：時干為甲則用旬首之儀
  const hourStem = hour[0] as Stem
  const fuTo = palaceOfStem(earth, hourStem === '甲' ? xunYi : hourStem)
  // 值使加時支：自旬首之宮起，時干序幾步就走幾步
  const shiTo = outer(walk(xunHome, STEMS.indexOf(hourStem), dun))

  const starMove = rotation(fuFrom, fuTo)
  const doorMove = rotation(fuFrom, shiTo)
  const godStep = dun === '陽' ? 1 : -1

  const palaces: QimenPalace[] = Array.from({ length: 9 }, (_, i) => ({
    palace: (i + 1) as PalaceNo,
    gua: GUA[i],
    earth: i === 4 ? [earth[4]] : earthOf((i + 1) as PalaceNo),
    heaven: [],
    stars: [],
    door: null,
    god: null,
  }))

  for (const home of RING) {
    const to = palaces[starMove(home) - 1]
    to.heaven = earthOf(home)
    to.stars = home === 2 ? ['天芮', '天禽'] : [HOME_STAR[home - 1]]
    palaces[doorMove(home) - 1].door = HOME_DOOR[home - 1]
  }
  GODS.forEach((god, i) => {
    const at = RING[(RING.indexOf(fuTo) + godStep * i + 8) % 8]
    palaces[at - 1].god = god
  })

  return { dun, ju, hour, xunShou, xunYi, zhiFu, zhiFuPalace: fuTo, zhiShi, zhiShiPalace: shiTo, palaces }
}
