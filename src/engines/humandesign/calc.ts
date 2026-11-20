/**
 * 人類圖排盤核心（純函式）。
 *
 * - 星曆：astronomy-engine（MIT）。地心視黃經，真黃道、當日分點（tropical），與 src/core/astro 同一套算法。
 * - 交點：真交點（月球密切軌道的升交點），由 GeoMoonState 的位置、速度向量轉到當日黃道後求角動量方向。
 *   人類圖計算器（Jovian Archive、Genetic Matrix、SharpAstrology.HumanDesign）皆採真交點。
 * - 設計時刻：出生時太陽視黃經回推 88° 的時刻（非 88 天），以割線法反解到 1e-7°。
 */
import {
  Body,
  Ecliptic,
  EclipticGeoMoon,
  GeoMoonState,
  GeoVector,
  RotateVector,
  Rotation_EQJ_ECT,
  SunPosition,
  Vector,
} from 'astronomy-engine'
import { norm180, norm360 } from '@/core/astro'
import {
  CENTER_IDS,
  CHANNELS,
  GATE_ORDER,
  GATE_SPAN,
  GATE_WHEEL_START,
  LINE_SPAN,
  MOTOR_CENTERS,
  centerOfGate,
  type CenterId,
} from '@/data/humandesign'

export type HdBody =
  | 'Sun'
  | 'Earth'
  | 'Moon'
  | 'NorthNode'
  | 'SouthNode'
  | 'Mercury'
  | 'Venus'
  | 'Mars'
  | 'Jupiter'
  | 'Saturn'
  | 'Uranus'
  | 'Neptune'
  | 'Pluto'

export const HD_BODIES: readonly HdBody[] = [
  'Sun',
  'Earth',
  'Moon',
  'NorthNode',
  'SouthNode',
  'Mercury',
  'Venus',
  'Mars',
  'Jupiter',
  'Saturn',
  'Uranus',
  'Neptune',
  'Pluto',
]

export const HD_BODY_ZH: Record<HdBody, string> = {
  Sun: '太陽',
  Earth: '地球',
  Moon: '月亮',
  NorthNode: '北交點',
  SouthNode: '南交點',
  Mercury: '水星',
  Venus: '金星',
  Mars: '火星',
  Jupiter: '木星',
  Saturn: '土星',
  Uranus: '天王星',
  Neptune: '海王星',
  Pluto: '冥王星',
}

export type HdType = 'generator' | 'manifesting-generator' | 'projector' | 'manifestor' | 'reflector'

export const TYPE_ZH: Record<HdType, string> = {
  generator: '生產者',
  'manifesting-generator': '顯示生產者',
  projector: '投射者',
  manifestor: '顯示者',
  reflector: '反映者',
}

export type HdAuthority =
  | 'emotional'
  | 'sacral'
  | 'splenic'
  | 'ego-manifested'
  | 'ego-projected'
  | 'self-projected'
  | 'mental'
  | 'lunar'

export const AUTHORITY_ZH: Record<HdAuthority, string> = {
  emotional: '情緒權威',
  sacral: '薦骨權威',
  splenic: '直覺權威',
  'ego-manifested': '意志力權威（顯示型）',
  'ego-projected': '意志力權威（投射型）',
  'self-projected': '自我投射權威',
  mental: '無內在權威（環境／心智）',
  lunar: '月亮週期',
}

export type HdDefinition = 'none' | 'single' | 'split' | 'triple-split' | 'quadruple-split'

export const DEFINITION_ZH: Record<HdDefinition, string> = {
  none: '無定義',
  single: '一分人',
  split: '二分人',
  'triple-split': '三分人',
  'quadruple-split': '四分人',
}

export type HdAngle = 'right' | 'juxtaposition' | 'left'

export const ANGLE_ZH: Record<HdAngle, string> = {
  right: '右角度',
  juxtaposition: '並列角度',
  left: '左角度',
}

export interface Activation {
  /** 熱帶黃經 0–360 */
  longitude: number
  gate: number
  /** 爻 1–6 */
  line: number
}

export type Activations = Record<HdBody, Activation>

export interface Channel {
  gates: [number, number]
  centers: [CenterId, CenterId]
}

export interface Profile {
  personality: number
  design: number
  /** 例：'5/1' */
  label: string
}

export interface Cross {
  angle: HdAngle
  /** [個性太陽, 個性地球, 設計太陽, 設計地球] */
  gates: [number, number, number, number]
}

export interface Bodygraph {
  gates: number[]
  channels: Channel[]
  definedCenters: CenterId[]
  type: HdType
  authority: HdAuthority
  definition: HdDefinition
  profile: Profile
  cross: Cross
}

const DEG = 180 / Math.PI
const DAY_MS = 86400000

/** 黃經 → 閘門與爻。 */
export function activationOf(longitude: number): Activation {
  const lon = norm360(longitude)
  const x = norm360(lon - GATE_WHEEL_START)
  const idx = Math.min(63, Math.floor(x / GATE_SPAN))
  const line = Math.min(6, Math.floor((x - idx * GATE_SPAN) / LINE_SPAN) + 1)
  return { longitude: lon, gate: GATE_ORDER[idx], line }
}

export function sunLongitude(date: Date): number {
  return norm360(SunPosition(date).elon)
}

/** 真交點（密切升交點）黃經，當日黃道與分點。 */
export function trueNorthNode(date: Date): number {
  const s = GeoMoonState(date)
  const rot = Rotation_EQJ_ECT(date)
  const r = RotateVector(rot, new Vector(s.x, s.y, s.z, s.t))
  const v = RotateVector(rot, new Vector(s.vx, s.vy, s.vz, s.t))
  const hx = r.y * v.z - r.z * v.y
  const hy = r.z * v.x - r.x * v.z
  return norm360(Math.atan2(hx, -hy) * DEG)
}

const PLANET_BODY: Record<'Mercury' | 'Venus' | 'Mars' | 'Jupiter' | 'Saturn' | 'Uranus' | 'Neptune' | 'Pluto', Body> = {
  Mercury: Body.Mercury,
  Venus: Body.Venus,
  Mars: Body.Mars,
  Jupiter: Body.Jupiter,
  Saturn: Body.Saturn,
  Uranus: Body.Uranus,
  Neptune: Body.Neptune,
  Pluto: Body.Pluto,
}

export function longitudes(date: Date): Record<HdBody, number> {
  const sun = sunLongitude(date)
  const node = trueNorthNode(date)
  const out = {
    Sun: sun,
    Earth: norm360(sun + 180),
    Moon: norm360(EclipticGeoMoon(date).lon),
    NorthNode: node,
    SouthNode: norm360(node + 180),
  } as Record<HdBody, number>
  for (const [id, body] of Object.entries(PLANET_BODY)) {
    out[id as HdBody] = norm360(Ecliptic(GeoVector(body, date, true)).elon)
  }
  return out
}

export function activations(date: Date): Activations {
  const lons = longitudes(date)
  return Object.fromEntries(HD_BODIES.map((b) => [b, activationOf(lons[b])])) as Activations
}

/** 設計時刻：太陽視黃經比出生時少 88° 的那一刻（約出生前 88–92 天）。 */
export function designInstant(birth: Date): Date {
  const target = norm360(sunLongitude(birth) - 88)
  const f = (ms: number) => norm180(sunLongitude(new Date(ms)) - target)
  // 太陽日速 0.95–1.02°，先用平均速度估初值，再以割線法收斂
  let t0 = birth.getTime() - (88 / 0.9856) * DAY_MS
  let t1 = t0 - DAY_MS
  let f0 = f(t0)
  let f1 = f(t1)
  for (let i = 0; i < 30 && Math.abs(f1) > 1e-7; i++) {
    const t2 = t1 - (f1 * (t1 - t0)) / (f1 - f0)
    t0 = t1
    f0 = f1
    t1 = t2
    f1 = f(t1)
  }
  return new Date(Math.round(t1))
}

/** 由已啟動閘門推出通道、定義中心、類型、權威、定義與輪迴交叉。 */
export function bodygraph(personality: Activations, design: Activations): Bodygraph {
  const active = new Set<number>()
  for (const b of HD_BODIES) {
    active.add(personality[b].gate)
    active.add(design[b].gate)
  }
  const channels: Channel[] = CHANNELS.filter(([a, b]) => active.has(a) && active.has(b)).map(
    ([a, b]) => ({ gates: [a, b], centers: [centerOfGate(a), centerOfGate(b)] }),
  )
  const defined = new Set<CenterId>(channels.flatMap((c) => c.centers))
  const definedCenters = CENTER_IDS.filter((c) => defined.has(c))

  const comp = components(definedCenters, channels)
  const linked = (a: CenterId, b: CenterId) => comp.has(a) && comp.get(a) === comp.get(b)
  const motorToThroat = MOTOR_CENTERS.some((m) => linked(m, 'throat'))

  const type: HdType =
    definedCenters.length === 0
      ? 'reflector'
      : defined.has('sacral')
        ? motorToThroat
          ? 'manifesting-generator'
          : 'generator'
        : motorToThroat
          ? 'manifestor'
          : 'projector'

  const authority = authorityOf(type, defined, linked)
  const count = new Set(comp.values()).size
  const definition = (['none', 'single', 'split', 'triple-split', 'quadruple-split'] as const)[count]

  const p = personality.Sun.line
  const d = design.Sun.line
  const angle: HdAngle = p === 4 && d === 1 ? 'juxtaposition' : p >= 5 ? 'left' : 'right'

  return {
    gates: [...active].sort((a, b) => a - b),
    channels,
    definedCenters,
    type,
    authority,
    definition,
    profile: { personality: p, design: d, label: `${p}/${d}` },
    cross: {
      angle,
      gates: [personality.Sun.gate, personality.Earth.gate, design.Sun.gate, design.Earth.gate],
    },
  }
}

function authorityOf(
  type: HdType,
  defined: Set<CenterId>,
  linked: (a: CenterId, b: CenterId) => boolean,
): HdAuthority {
  if (type === 'reflector') return 'lunar'
  if (defined.has('solar-plexus')) return 'emotional'
  if (defined.has('sacral')) return 'sacral'
  if (defined.has('spleen')) return 'splenic'
  if (defined.has('heart')) return type === 'manifestor' ? 'ego-manifested' : 'ego-projected'
  if (linked('g', 'throat')) return 'self-projected'
  return 'mental'
}

/** 已定義中心的連通塊編號。 */
function components(centers: readonly CenterId[], channels: readonly Channel[]): Map<CenterId, number> {
  const adj = new Map<CenterId, CenterId[]>(centers.map((c) => [c, []]))
  for (const { centers: [a, b] } of channels) {
    adj.get(a)!.push(b)
    adj.get(b)!.push(a)
  }
  const comp = new Map<CenterId, number>()
  let n = 0
  for (const start of centers) {
    if (comp.has(start)) continue
    const stack = [start]
    comp.set(start, n)
    while (stack.length) {
      for (const next of adj.get(stack.pop()!)!) {
        if (comp.has(next)) continue
        comp.set(next, n)
        stack.push(next)
      }
    }
    n++
  }
  return comp
}
