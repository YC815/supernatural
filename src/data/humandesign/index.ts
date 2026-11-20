/**
 * 人類圖（Human Design）系統的結構對照表：閘門輪順序、九大中心所屬閘門、36 條通道。
 *
 * 出處：Ra Uru Hu 於 1987 年發表的人類圖系統（Rave Mandala／Bodygraph 結構）。
 * 交叉核對：SharpAstrology.HumanDesign（MIT，github.com/CReizner/SharpAstrology.HumanDesign，
 *   2026-11-20 取得；閘門輪偏移 HdOffsetToZodiac = 3.875° 即閘門 17 起點，等價於閘門 41 起於黃經 302°）。
 * 版本：本表 1.0.0（2026-11-20 整理）。
 * 授權：本檔只收結構性事實（數字對應、中心歸屬、通道兩端），不含任何人類圖官方文字；
 *   事實本身不受著作權保護，本檔整理成果依專案授權（MIT）釋出。
 *   「Human Design」為 Jovian Archive 的商標，本專案未獲授權、亦無關聯。
 */

export type CenterId =
  | 'head'
  | 'ajna'
  | 'throat'
  | 'g'
  | 'heart'
  | 'sacral'
  | 'solar-plexus'
  | 'spleen'
  | 'root'

export const CENTER_IDS: readonly CenterId[] = [
  'head',
  'ajna',
  'throat',
  'g',
  'heart',
  'sacral',
  'solar-plexus',
  'spleen',
  'root',
]

export const CENTER_ZH: Record<CenterId, string> = {
  head: '頭頂中心',
  ajna: '邏輯中心',
  throat: '喉嚨中心',
  g: 'G 中心（自我）',
  heart: '意志力中心',
  sacral: '薦骨中心',
  'solar-plexus': '情緒中心',
  spleen: '直覺中心',
  root: '根部中心',
}

/** 四個動力中心。 */
export const MOTOR_CENTERS: readonly CenterId[] = ['heart', 'sacral', 'solar-plexus', 'root']

/** 閘門輪起點：閘門 41 起於水瓶座 2°00′00″ = 熱帶黃經 302°。 */
export const GATE_WHEEL_START = 302

/** 每閘門 5.625°（360/64），每爻 0.9375°（5.625/6）。 */
export const GATE_SPAN = 360 / 64
export const LINE_SPAN = GATE_SPAN / 6

/** 自黃經 302° 起沿黃經增加方向的閘門順序。 */
export const GATE_ORDER: readonly number[] = [
  41, 19, 13, 49, 30, 55, 37, 63, 22, 36, 25, 17, 21, 51, 42, 3, 27, 24, 2, 23, 8, 20, 16, 35, 45, 12,
  15, 52, 39, 53, 62, 56, 31, 33, 7, 4, 29, 59, 40, 64, 47, 6, 46, 18, 48, 57, 32, 50, 28, 44, 1, 43,
  14, 34, 9, 5, 26, 11, 10, 58, 38, 54, 61, 60,
]

export const CENTER_GATES: Record<CenterId, readonly number[]> = {
  head: [64, 61, 63],
  ajna: [47, 24, 4, 17, 43, 11],
  throat: [62, 23, 56, 35, 12, 45, 33, 8, 31, 20, 16],
  g: [1, 13, 25, 46, 2, 15, 10, 7],
  heart: [21, 40, 26, 51],
  sacral: [5, 14, 29, 59, 9, 3, 42, 27, 34],
  'solar-plexus': [6, 37, 22, 36, 30, 55, 49],
  spleen: [48, 57, 44, 50, 32, 28, 18],
  root: [53, 60, 52, 19, 39, 41, 58, 38, 54],
}

/** 36 條通道，兩端閘門由小到大。 */
export const CHANNELS: readonly (readonly [number, number])[] = [
  [1, 8],
  [2, 14],
  [3, 60],
  [4, 63],
  [5, 15],
  [6, 59],
  [7, 31],
  [9, 52],
  [10, 20],
  [10, 34],
  [10, 57],
  [11, 56],
  [12, 22],
  [13, 33],
  [16, 48],
  [17, 62],
  [18, 58],
  [19, 49],
  [20, 34],
  [20, 57],
  [21, 45],
  [23, 43],
  [24, 61],
  [25, 51],
  [26, 44],
  [27, 50],
  [28, 38],
  [29, 46],
  [30, 41],
  [32, 54],
  [34, 57],
  [35, 36],
  [37, 40],
  [39, 55],
  [42, 53],
  [47, 64],
]

const GATE_CENTER = new Map<number, CenterId>(
  CENTER_IDS.flatMap((c) => CENTER_GATES[c].map((g) => [g, c] as const)),
)

export function centerOfGate(gate: number): CenterId {
  const c = GATE_CENTER.get(gate)
  if (!c) throw new Error(`沒有這個閘門：${gate}`)
  return c
}

export * from './texts'
