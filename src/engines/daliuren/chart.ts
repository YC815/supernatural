/**
 * 大六壬純排盤：日干支、占時、月將 → 天地盤、四課、三傳、天將、遁干、旬空。
 * 不碰時間與時區；依據《六壬大全》卷一「入手法」、卷七「課經集」與《六壬指南》卷一「心印賦」注。
 */

export const GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const
export const ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const

export type Gan = (typeof GAN)[number]
export type Zhi = (typeof ZHI)[number]
type Wuxing = '木' | '火' | '土' | '金' | '水'

export const GENERALS = [
  '貴人', '螣蛇', '朱雀', '六合', '勾陳', '青龍', '天空', '白虎', '太常', '玄武', '太陰', '天后',
] as const
export type General = (typeof GENERALS)[number]

export type Method = '賊剋' | '比用' | '涉害' | '遙剋' | '昴星' | '別責' | '八專' | '伏吟' | '返吟'

/** 課體名：九宗門之下的細目 */
export type KeTi =
  | '元首' | '重審' | '知一' | '涉害' | '見機' | '察微' | '綴瑕'
  | '蒿矢' | '彈射' | '虎視轉蓬' | '冬蛇掩目' | '別責' | '八專'
  | '自任' | '自信' | '無依'

export type KeRelation = '上剋下' | '下賊上' | null
export type LiuQin = '兄弟' | '子孫' | '妻財' | '官鬼' | '父母'

export interface Ke {
  /** 1–4 */
  index: number
  upper: Zhi
  /** 第一課為日干，其餘為地支 */
  lower: Gan | Zhi
  relation: KeRelation
  general: General
  /** 上神遁干；旬空則為 null */
  dun: Gan | null
}

export interface Chuan {
  position: '初' | '中' | '末'
  zhi: Zhi
  /** 此神所臨的地盤支 */
  on: Zhi
  general: General
  dun: Gan | null
  liuqin: LiuQin
  kong: boolean
}

export interface ChartParts {
  dayGan: Gan
  dayZhi: Zhi
  hourZhi: Zhi
  /** 月將（太陽所在宮的地支） */
  yueJiang: Zhi
}

export interface DaliurenCore extends ChartParts {
  /** 地盤子…亥（index 0–11）上所加的天盤支 */
  tianpan: Zhi[]
  daytime: boolean
  guiren: Zhi
  guirenDirection: '順' | '逆'
  /** 天盤支 → 天將 */
  generals: Record<Zhi, General>
  ke: Ke[]
  chuan: Chuan[]
  method: Method
  keTi: KeTi
  /** 返吟有剋時，依賊剋法所得的課體（元首、重審…） */
  subKeTi: KeTi | null
  xun: string
  kong: [Zhi, Zhi]
}

const GAN_WX: Wuxing[] = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水']
const ZHI_WX: Wuxing[] = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水']
const SHENG: Wuxing[] = ['木', '火', '土', '金', '水']

/** 十干寄宮：甲寅 乙辰 丙戊巳 丁己未 庚申 辛戌 壬亥 癸丑 */
const JI_GONG: Zhi[] = ['寅', '辰', '巳', '未', '巳', '未', '申', '戌', '亥', '丑']

/** 晝貴、夜貴（俗例：甲戊庚牛羊、乙己鼠猴鄉、丙丁豬雞位、壬癸蛇兔藏、六辛逢馬虎） */
const GUI_DAY: Zhi[] = ['丑', '子', '亥', '亥', '丑', '子', '丑', '午', '巳', '巳']
const GUI_NIGHT: Zhi[] = ['未', '申', '酉', '酉', '未', '申', '未', '寅', '卯', '卯']

/** 刑：子刑卯、卯刑子；寅刑巳、巳刑申、申刑寅；丑刑戌、戌刑未、未刑丑；辰午酉亥自刑 */
const XING: Zhi[] = ['卯', '戌', '巳', '子', '辰', '申', '午', '丑', '寅', '酉', '未', '亥']

export const zi = (z: Zhi) => ZHI.indexOf(z)
const gi = (g: Gan) => GAN.indexOf(g)
export const zhiAt = (n: number): Zhi => ZHI[((n % 12) + 12) % 12]
const isZhi = (x: Gan | Zhi): x is Zhi => (ZHI as readonly string[]).includes(x)

function wx(x: Gan | Zhi): Wuxing {
  return isZhi(x) ? ZHI_WX[zi(x)] : GAN_WX[gi(x)]
}

/** a 剋 b */
function ke(a: Wuxing, b: Wuxing): boolean {
  return SHENG[(SHENG.indexOf(a) + 2) % 5] === b
}

const yang = (x: Gan | Zhi) => (isZhi(x) ? zi(x) : gi(x)) % 2 === 0

export function liuqin(dayGan: Gan, z: Zhi): LiuQin {
  const step = (SHENG.indexOf(ZHI_WX[zi(z)]) - SHENG.indexOf(GAN_WX[gi(dayGan)]) + 5) % 5
  return (['兄弟', '子孫', '妻財', '官鬼', '父母'] as const)[step]
}

/** 地盤某位上所寄的天干 */
function ganOn(z: Zhi): Gan[] {
  return GAN.filter((_, i) => JI_GONG[i] === z)
}

/** 驛馬：申子辰馬在寅，寅午戌馬在申，巳酉丑馬在亥，亥卯未馬在巳 */
export function yima(z: Zhi): Zhi {
  return zhiAt([2, 11, 8, 5][zi(z) % 4])
}

/** 旬首支與旬空 */
function xunOf(dayGan: Gan, dayZhi: Zhi) {
  const start = zi(dayZhi) - gi(dayGan)
  return { xun: `甲${zhiAt(start)}`, start, kong: [zhiAt(start + 10), zhiAt(start + 11)] as [Zhi, Zhi] }
}

function dunGan(start: number, z: Zhi): Gan | null {
  const n = (zi(z) - start + 12) % 12
  return n < 10 ? GAN[n] : null
}

/**
 * 涉害深淺：自所臨地盤前行至本家（兩端不計），途中地盤支與寄干逐一計數。
 * 下賊上數「剋此神者」，上剋下數「此神所剋者」。
 */
export function shehaiDepth(shen: Zhi, on: Zhi, relation: KeRelation): number {
  const s = ZHI_WX[zi(shen)]
  const hit = (x: Gan | Zhi) => (relation === '上剋下' ? ke(s, wx(x)) : ke(wx(x), s))
  let depth = 0
  for (let n = zi(on) + 1; zhiAt(n) !== shen; n++) {
    const z = zhiAt(n)
    depth += [z, ...ganOn(z)].filter(hit).length
  }
  return depth
}

const MENG = new Set<Zhi>(['寅', '申', '巳', '亥'])
const ZHONG = new Set<Zhi>(['子', '午', '卯', '酉'])

/** 下臨地盤：第一課看寄宮 */
function onOf(k: Ke): Zhi {
  return isZhi(k.lower) ? k.lower : JI_GONG[gi(k.lower)]
}

/** 上神相同者只算一個 */
function uniqueByUpper(list: Ke[]): Ke[] {
  return list.filter((k, i) => list.findIndex((o) => o.upper === k.upper) === i)
}

interface Pick {
  ke: Ke
  method: Method
  keTi: KeTi
}

/** 涉害：比深淺；復等取孟（見機）、仲（察微），再等則剛日取干上、柔日取支上（綴瑕）。 */
function pickShehai(cands: Ke[], dayGan: Gan): Pick {
  const depths = cands.map((k) => shehaiDepth(k.upper, onOf(k), k.relation))
  const max = Math.max(...depths)
  const deepest = cands.filter((_, i) => depths[i] === max)
  if (deepest.length === 1) return { ke: deepest[0], method: '涉害', keTi: '涉害' }
  const meng = deepest.filter((k) => MENG.has(onOf(k)))
  if (meng.length === 1) return { ke: meng[0], method: '涉害', keTi: '見機' }
  const zhong = meng.length ? [] : deepest.filter((k) => ZHONG.has(onOf(k)))
  if (zhong.length === 1) return { ke: zhong[0], method: '涉害', keTi: '察微' }
  const pool = meng.length ? meng : zhong.length ? zhong : deepest
  const preferred = yang(dayGan) ? [1, 2, 3, 4] : [3, 4, 1, 2]
  const ke = preferred.map((i) => pool.find((k) => k.index === i)).find((k) => k !== undefined) ?? pool[0]
  return { ke, method: '涉害', keTi: '綴瑕' }
}

/** 多個候選：比用（與日干陰陽同者），俱比俱不比則涉害。 */
function pickAmong(cands: Ke[], dayGan: Gan): Pick {
  const bi = cands.filter((k) => yang(k.upper) === yang(dayGan))
  if (bi.length === 1) return { ke: bi[0], method: '比用', keTi: '知一' }
  return pickShehai(bi.length ? bi : cands, dayGan)
}

/** 賊剋法：先取下賊上，無則上剋下；一個為重審／元首，多個比用、涉害。 */
function pickZeike(ke4: Ke[], dayGan: Gan): Pick | null {
  const zei = uniqueByUpper(ke4.filter((k) => k.relation === '下賊上'))
  const shang = uniqueByUpper(ke4.filter((k) => k.relation === '上剋下'))
  const [list, single] = zei.length ? [zei, '重審' as const] : [shang, '元首' as const]
  if (list.length === 0) return null
  if (list.length === 1) return { ke: list[0], method: '賊剋', keTi: single }
  return pickAmong(list, dayGan)
}

/** 遙剋：第二三四課上神與日干相剋；先取神剋日（蒿矢），無則日剋神（彈射）。 */
function pickYaoke(ke4: Ke[], dayGan: Gan): Pick | null {
  const others = uniqueByUpper(ke4.slice(1))
  const g = GAN_WX[gi(dayGan)]
  const haoshi = others.filter((k) => ke(ZHI_WX[zi(k.upper)], g))
  const danshe = others.filter((k) => ke(g, ZHI_WX[zi(k.upper)]))
  const [list, name] = haoshi.length ? [haoshi, '蒿矢' as const] : [danshe, '彈射' as const]
  if (list.length === 0) return null
  if (list.length === 1) return { ke: list[0], method: '遙剋', keTi: name }
  const bi = list.filter((k) => yang(k.upper) === yang(dayGan))
  const ke1 = bi.length === 1 ? bi[0] : (bi.length ? bi : list)[0]
  return { ke: ke1, method: '遙剋', keTi: name }
}

/** 刑；自刑時回傳自身 */
const xing = (z: Zhi): Zhi => XING[zi(z)]
const chong = (z: Zhi): Zhi => zhiAt(zi(z) + 6)

interface Sanchuan {
  zhis: [Zhi, Zhi, Zhi]
  method: Method
  keTi: KeTi
  subKeTi: KeTi | null
}

function fuyin(ke4: Ke[], dayGan: Gan): Sanchuan {
  const ganShang = ke4[0].upper
  const zhiShang = ke4[2].upper
  const youke = ke4[0].relation !== null
  const fromGan = youke || yang(dayGan)
  const chu = fromGan ? ganShang : zhiShang
  const zhong = xing(chu) === chu ? (fromGan ? zhiShang : ganShang) : xing(chu)
  const mo = xing(zhong) === zhong || xing(zhong) === chu ? chong(zhong) : xing(zhong)
  return { zhis: [chu, zhong, mo], method: '伏吟', keTi: yang(dayGan) ? '自任' : '自信', subKeTi: null }
}

function fanyin(ke4: Ke[], dayGan: Gan, dayZhi: Zhi, follow: (z: Zhi) => Zhi): Sanchuan {
  const pick = pickZeike(ke4, dayGan)
  if (pick) {
    const chu = pick.ke.upper
    return { zhis: [chu, follow(chu), follow(follow(chu))], method: '返吟', keTi: pick.keTi, subKeTi: pick.keTi }
  }
  return { zhis: [yima(dayZhi), ke4[2].upper, ke4[0].upper], method: '返吟', keTi: '無依', subKeTi: null }
}

/** 第一課以寄宮比對，例：丙日午加巳與巳上午同課 */
function distinctKe(ke4: Ke[]): number {
  return new Set(ke4.map((k) => `${k.upper}${onOf(k)}`)).size
}

/** 四課 → 三傳，依九宗門的先後。 */
function sanchuan(ke4: Ke[], parts: ChartParts, follow: (z: Zhi) => Zhi, offset: number): Sanchuan {
  const { dayGan, dayZhi } = parts
  if (offset === 0) return fuyin(ke4, dayGan)
  if (offset === 6) return fanyin(ke4, dayGan, dayZhi, follow)
  const chain = (p: Pick): Sanchuan => {
    const chu = p.ke.upper
    return { zhis: [chu, follow(chu), follow(follow(chu))], method: p.method, keTi: p.keTi, subKeTi: null }
  }
  const zeike = pickZeike(ke4, dayGan)
  if (zeike) return chain(zeike)
  const ganShang = ke4[0].upper
  if (JI_GONG[gi(dayGan)] === dayZhi) {
    const chu = yang(dayGan) ? zhiAt(zi(ganShang) + 2) : zhiAt(zi(ke4[3].upper) - 2)
    return { zhis: [chu, ganShang, ganShang], method: '八專', keTi: '八專', subKeTi: null }
  }
  const yaoke = pickYaoke(ke4, dayGan)
  if (yaoke) return chain(yaoke)
  if (distinctKe(ke4) < 4) {
    const chu = yang(dayGan) ? follow(JI_GONG[(gi(dayGan) + 5) % 10]) : zhiAt(zi(dayZhi) + 4)
    return { zhis: [chu, ganShang, ganShang], method: '別責', keTi: '別責', subKeTi: null }
  }
  const you = zhiAt(9)
  if (yang(dayGan)) {
    return { zhis: [follow(you), ke4[2].upper, ganShang], method: '昴星', keTi: '虎視轉蓬', subKeTi: null }
  }
  const under = zhiAt(9 - offset)
  return { zhis: [under, ganShang, ke4[2].upper], method: '昴星', keTi: '冬蛇掩目', subKeTi: null }
}

/** 天將：晝夜取貴，貴人臨地盤亥至辰順布、巳至戌逆布。 */
function placeGenerals(dayGan: Gan, daytime: boolean, offset: number) {
  const guiren = (daytime ? GUI_DAY : GUI_NIGHT)[gi(dayGan)]
  const on = zhiAt(zi(guiren) - offset)
  const forward = ['亥', '子', '丑', '寅', '卯', '辰'].includes(on)
  const generals = {} as Record<Zhi, General>
  GENERALS.forEach((g, i) => {
    generals[zhiAt(zi(guiren) + (forward ? i : -i))] = g
  })
  return { guiren, direction: forward ? ('順' as const) : ('逆' as const), generals }
}

/** 卯至申為晝，酉至寅為夜（依占時） */
export function isDaytime(hourZhi: Zhi): boolean {
  const n = zi(hourZhi)
  return n >= 3 && n <= 8
}

export function buildCore(parts: ChartParts): DaliurenCore {
  const { dayGan, dayZhi, hourZhi, yueJiang } = parts
  const offset = (zi(yueJiang) - zi(hourZhi) + 12) % 12
  const tianpan = ZHI.map((_, i) => zhiAt(i + offset))
  const follow = (z: Zhi) => tianpan[zi(z)]
  const { start, xun, kong } = xunOf(dayGan, dayZhi)
  const daytime = isDaytime(hourZhi)
  const { guiren, direction, generals } = placeGenerals(dayGan, daytime, offset)

  const relation = (upper: Zhi, lower: Gan | Zhi): KeRelation => {
    if (ke(wx(upper), wx(lower))) return '上剋下'
    if (ke(wx(lower), wx(upper))) return '下賊上'
    return null
  }
  const mk = (index: number, upper: Zhi, lower: Gan | Zhi): Ke => ({
    index, upper, lower, relation: relation(upper, lower), general: generals[upper], dun: dunGan(start, upper),
  })
  const k1 = mk(1, follow(JI_GONG[gi(dayGan)]), dayGan)
  const k2 = mk(2, follow(k1.upper), k1.upper)
  const k3 = mk(3, follow(dayZhi), dayZhi)
  const k4 = mk(4, follow(k3.upper), k3.upper)
  const ke4 = [k1, k2, k3, k4]

  const sc = sanchuan(ke4, parts, follow, offset)
  const positions = ['初', '中', '末'] as const
  const chuan: Chuan[] = sc.zhis.map((z, i) => ({
    position: positions[i],
    zhi: z,
    on: zhiAt(zi(z) - offset),
    general: generals[z],
    dun: dunGan(start, z),
    liuqin: liuqin(dayGan, z),
    kong: kong.includes(z),
  }))

  return {
    ...parts, tianpan, daytime, guiren, guirenDirection: direction, generals,
    ke: ke4, chuan, method: sc.method, keTi: sc.keTi, subKeTi: sc.subKeTi, xun, kong,
  }
}

export { ke as wuxingKe, wx as wuxingOf }
