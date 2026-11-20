import { Solar } from 'lunar-javascript'
import type { CastContext, Engine, Fact, Focus, QuestionInput, Rng, Topic } from '@/core/types'
import { TRIGRAMS, hexagramByLines, hexagramByName } from '@/data/iching'
import type { TrigramName, YinYang } from '@/data/iching'
import {
  ADVANCE,
  GAN,
  GENERATIONS,
  LIUQIN_BY_STEP,
  LIUSHEN_ORDER,
  LIUSHEN_START,
  NAJIA,
  PALACES,
  PALACE_WUXING,
  SHENG_CYCLE,
  SHI_POSITION,
  ZHI,
  ZHI_WUXING,
  ruleText,
} from '@/data/liuyao'
import type { Gan, Generation, LiuQin, LiuShen, Wuxing, Zhi } from '@/data/liuyao'

export type { Gan, Generation, LiuQin, LiuShen, Wuxing, Zhi } from '@/data/liuyao'

/** 字=2（陰）、背=3（陽）。 */
export type Coin = 2 | 3
export type Toss = [Coin, Coin, Coin]
/** 6 老陰（動）、7 少陽、8 少陰、9 老陽（動）。 */
export type LineValue = 6 | 7 | 8 | 9

export interface LiuyaoCalendar {
  /** 當地民用時間 'YYYY-MM-DD HH:mm'，供顯示 */
  local: string
  monthGan: Gan
  /** 月建（依節氣） */
  monthZhi: Zhi
  dayGan: Gan
  /** 日辰 */
  dayZhi: Zhi
  /** 日柱旬空兩支 */
  xunkong: [Zhi, Zhi]
}

export interface HexInfo {
  number: number
  name: string
  palace: TrigramName
  palaceWuxing: Wuxing
  generation: Generation
}

export interface NajiaRef {
  gan: Gan
  zhi: Zhi
  wuxing: Wuxing
  /** 以本卦宮五行為我 */
  liuqin: LiuQin
}

/** 動爻化出的爻與本爻的關係。化耗＝本爻剋化爻；化洩＝本爻生化爻。 */
export type Transform = '化進' | '化退' | '回頭生' | '回頭剋' | '化比' | '化洩' | '化耗'

export interface ChangedLine extends NajiaRef {
  transform: Transform
  empty: boolean
}

export interface LiuyaoLine extends NajiaRef {
  /** 1 = 初爻 */
  position: number
  value: LineValue
  yinyang: YinYang
  moving: boolean
  liushen: LiuShen
  shi: boolean
  ying: boolean
  /** 地支落日柱旬空 */
  empty: boolean
  /** 動爻化出的爻；靜爻為 null */
  changed: ChangedLine | null
  /** 本卦缺的六親，取本宮首卦同位之爻為伏神；本爻即其飛神 */
  hidden: NajiaRef | null
}

export interface LiuyaoChart {
  /** 6 筆，index 0 = 初爻 */
  tosses: Toss[]
  calendar: LiuyaoCalendar
  primary: HexInfo
  /** 無動爻為 null */
  changed: HexInfo | null
  /** index 0 = 初爻 */
  lines: LiuyaoLine[]
  shi: number
  ying: number
  liuchong: boolean
  liuhe: boolean
}

// ── 基本運算 ──

const step = (from: Wuxing, to: Wuxing) => (SHENG_CYCLE.indexOf(to) - SHENG_CYCLE.indexOf(from) + 5) % 5
const generates = (a: Wuxing, b: Wuxing) => step(a, b) === 1
const overcomes = (a: Wuxing, b: Wuxing) => step(a, b) === 2
const zhiIndex = (z: Zhi) => ZHI.indexOf(z)
export const clashes = (a: Zhi, b: Zhi) => (zhiIndex(a) - zhiIndex(b) + 12) % 12 === 6
export const combines = (a: Zhi, b: Zhi) => (zhiIndex(a) + zhiIndex(b)) % 12 === 1

export function liuqinOf(me: Wuxing, other: Wuxing): LiuQin {
  return LIUQIN_BY_STEP[step(me, other)]
}

/** 日柱旬空：旬首地支 = 日支 − 日干，空亡為旬首往後第 10、11 支。 */
export function xunkongOf(gan: Gan, zhi: Zhi): [Zhi, Zhi] {
  const head = (zhiIndex(zhi) - GAN.indexOf(gan) + 12) % 12
  return [ZHI[(head + 10) % 12], ZHI[(head + 11) % 12]]
}

const TRIGRAM_BY_LINES = new Map(
  (Object.keys(TRIGRAMS) as TrigramName[]).map((name) => [TRIGRAMS[name].join(''), name]),
)

function trigramOf(lines: readonly YinYang[]): TrigramName {
  const name = TRIGRAM_BY_LINES.get(lines.join(''))
  if (!name) throw new Error(`不是八卦：${lines.join('')}`)
  return name
}

const PALACE_BY_HEX = new Map(
  (Object.keys(PALACES) as TrigramName[]).flatMap((palace) =>
    PALACES[palace].map((name, i) => [name, { palace, index: i }] as const),
  ),
)

function hexInfo(lines: readonly YinYang[]): HexInfo {
  const hex = hexagramByLines(lines)
  const entry = PALACE_BY_HEX.get(hex.name)
  if (!entry) throw new Error(`八宮表缺卦：${hex.name}`)
  return {
    number: hex.number,
    name: hex.name,
    palace: entry.palace,
    palaceWuxing: PALACE_WUXING[entry.palace],
    generation: GENERATIONS[entry.index],
  }
}

/** 六爻的納甲（天干、地支），index 0 = 初爻。 */
export function najiaOf(lines: readonly YinYang[]): { gan: Gan; zhi: Zhi }[] {
  const inner = NAJIA[trigramOf(lines.slice(0, 3))].inner
  const outer = NAJIA[trigramOf(lines.slice(3))].outer
  return [0, 1, 2, 3, 4, 5].map((i) => {
    const part = i < 3 ? inner : outer
    return { gan: part.gan, zhi: part.zhi[i % 3] }
  })
}

function najiaRef(me: Wuxing, nj: { gan: Gan; zhi: Zhi }): NajiaRef {
  const wuxing = ZHI_WUXING[nj.zhi]
  return { gan: nj.gan, zhi: nj.zhi, wuxing, liuqin: liuqinOf(me, wuxing) }
}

function transformOf(from: Zhi, to: Zhi): Transform {
  if (ADVANCE[from] === to) return '化進'
  if (ADVANCE[to] === from) return '化退'
  const BY_STEP: Transform[] = ['化比', '化洩', '化耗', '回頭剋', '回頭生']
  return BY_STEP[step(ZHI_WUXING[from], ZHI_WUXING[to])]
}

const toYinYang = (v: LineValue): YinYang => (v === 7 || v === 9 ? 1 : 0)
const isMoving = (v: LineValue) => v === 6 || v === 9

// ── 排盤 ──

/** 由六爻數值（6/7/8/9，index 0 = 初爻）與日月排盤。 */
export function chartFromValues(values: readonly LineValue[], calendar: LiuyaoCalendar, tosses: Toss[] = []): LiuyaoChart {
  if (values.length !== 6) throw new Error(`爻數必須為 6，收到 ${values.length}`)
  const primaryLines = values.map(toYinYang)
  const changedLines = values.map((v) => (isMoving(v) ? 1 - toYinYang(v) : toYinYang(v)) as YinYang)
  const primary = hexInfo(primaryLines)
  const anyMoving = values.some(isMoving)
  const changed = anyMoving ? hexInfo(changedLines) : null

  const me = primary.palaceWuxing
  const shi = SHI_POSITION[GENERATIONS.indexOf(primary.generation)]
  const ying = ((shi + 2) % 6) + 1
  const empties = new Set<Zhi>(calendar.xunkong)
  const startShen = LIUSHEN_ORDER.indexOf(LIUSHEN_START[calendar.dayGan])

  const base = najiaOf(primaryLines).map((nj) => najiaRef(me, nj))
  const after = najiaOf(changedLines).map((nj) => najiaRef(me, nj))
  const present = new Set(base.map((l) => l.liuqin))
  const head = najiaOf(TRIGRAMS[primary.palace].concat(TRIGRAMS[primary.palace]) as YinYang[]).map((nj) => najiaRef(me, nj))

  const lines = base.map((ref, i): LiuyaoLine => ({
    ...ref,
    position: i + 1,
    value: values[i],
    yinyang: primaryLines[i],
    moving: isMoving(values[i]),
    liushen: LIUSHEN_ORDER[(startShen + i) % 6],
    shi: shi === i + 1,
    ying: ying === i + 1,
    empty: empties.has(ref.zhi),
    changed: isMoving(values[i])
      ? { ...after[i], transform: transformOf(ref.zhi, after[i].zhi), empty: empties.has(after[i].zhi) }
      : null,
    hidden: present.has(head[i].liuqin) ? null : head[i],
  }))

  const pairs = [0, 1, 2].map((i) => [base[i].zhi, base[i + 3].zhi] as const)
  return {
    tosses,
    calendar,
    primary,
    changed,
    lines,
    shi,
    ying,
    liuchong: pairs.every(([a, b]) => clashes(a, b)),
    liuhe: pairs.every(([a, b]) => combines(a, b)),
  }
}

const sumToss = (t: Toss) => (t[0] + t[1] + t[2]) as LineValue

/** 由六次擲錢（index 0 = 初爻）與日月排盤。 */
export function chartFromThrows(tosses: Toss[], calendar: LiuyaoCalendar): LiuyaoChart {
  if (tosses.length !== 6) throw new Error(`擲錢次數必須為 6，收到 ${tosses.length}`)
  return chartFromValues(tosses.map(sumToss), calendar, tosses)
}

/** 用 rng 擲一爻（三枚錢）。 */
export function tossLine(rng: Rng): Toss {
  const coin = (): Coin => (rng() < 0.5 ? 2 : 3)
  return [coin(), coin(), coin()]
}

/** UTC 瞬間 → 指定時區當地的年月日時分。 */
function localParts(instant: string, timeZone: string) {
  const date = new Date(instant)
  if (Number.isNaN(date.getTime())) throw new Error(`askedAt 不是有效時間：${instant}`)
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  }).formatToParts(date)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour'), minute: get('minute') }
}

const pad = (n: number) => String(n).padStart(2, '0')

/** 提問瞬間 → 月建、日辰、旬空。月建依交節時刻；日辰以當地 0 時換日。 */
export function calendarOf(askedAt: string, timezone: string): LiuyaoCalendar {
  const t = localParts(askedAt, timezone)
  const ec = Solar.fromYmdHms(t.year, t.month, t.day, t.hour, t.minute, 0).getLunar().getEightChar()
  ec.setSect(2)
  const dayGan = ec.getDayGan() as Gan
  const dayZhi = ec.getDayZhi() as Zhi
  return {
    local: `${t.year}-${pad(t.month)}-${pad(t.day)} ${pad(t.hour)}:${pad(t.minute)}`,
    monthGan: ec.getMonthGan() as Gan,
    monthZhi: ec.getMonthZhi() as Zhi,
    dayGan,
    dayZhi,
    xunkong: xunkongOf(dayGan, dayZhi),
  }
}

function cast(input: QuestionInput, ctx: CastContext): LiuyaoChart {
  const tosses = [0, 1, 2, 3, 4, 5].map(() => tossLine(ctx.rng))
  return chartFromThrows(tosses, calendarOf(input.askedAt, input.timezone))
}

// ── 用神與旺衰 ──

export type YongshenKind = LiuQin | '世爻'

/** 依主題取用神。感情不分問者性別，妻財、官鬼並取。 */
export const YONGSHEN_BY_TOPIC: Record<Topic, YongshenKind[]> = {
  感情: ['妻財', '官鬼'],
  事業: ['官鬼'],
  財運: ['妻財'],
  健康: ['子孫'],
  學業: ['父母'],
  其他: ['世爻'],
}

export type MonthState = '臨月' | '月扶' | '月生' | '月剋' | '月破' | '月休'
export type DayState = '臨日' | '日扶' | '日生' | '日剋' | '日沖' | '日休'

export interface Assessment {
  kind: YongshenKind
  /** 落在哪一爻（伏神則為其飛神所在爻位） */
  position: number
  /** true = 不上卦，取伏神 */
  hidden: boolean
  zhi: Zhi
  wuxing: Wuxing
  liushen: LiuShen
  moving: boolean
  empty: boolean
  month: MonthState
  day: DayState
  /** 月日臨、扶、生且非月破 */
  strong: boolean
  /** 受傷來源：月剋、月破、日剋、日破、動爻剋、回頭剋 */
  hurt: string[]
  /** 得助來源：動爻生、回頭生 */
  helped: string[]
  transform: Transform | null
  /** 化出之爻旬空 */
  changedEmpty: boolean
}

function monthState(m: Zhi, z: Zhi): MonthState {
  if (m === z) return '臨月'
  if (clashes(m, z)) return '月破'
  const s = step(ZHI_WUXING[m], ZHI_WUXING[z])
  return (['月扶', '月生', '月剋', '月休', '月休'] as const)[s]
}

function dayState(d: Zhi, z: Zhi): DayState {
  if (d === z) return '臨日'
  if (clashes(d, z)) return '日沖'
  const s = step(ZHI_WUXING[d], ZHI_WUXING[z])
  return (['日扶', '日生', '日剋', '日休', '日休'] as const)[s]
}

/** 同類多現：持世 > 發動 > 持應 > 爻位低者。 */
function rank(l: LiuyaoLine): number {
  return (l.shi ? 0 : l.moving ? 10 : l.ying ? 20 : 30) + l.position
}

function locate(chart: LiuyaoChart, kind: YongshenKind): { line: LiuyaoLine; ref: NajiaRef; hidden: boolean } {
  if (kind === '世爻') {
    const line = chart.lines[chart.shi - 1]
    return { line, ref: line, hidden: false }
  }
  const shown = chart.lines.filter((l) => l.liuqin === kind).sort((a, b) => rank(a) - rank(b))
  if (shown.length > 0) return { line: shown[0], ref: shown[0], hidden: false }
  // 八純首卦五行俱全，不上卦者必有伏神；多個取爻位低者
  const line = chart.lines.find((l) => l.hidden?.liuqin === kind)
  if (!line?.hidden) throw new Error(`找不到用神：${kind}`)
  return { line, ref: line.hidden, hidden: true }
}

/** 評估某類用神：月日旺衰、旬空、動變、受傷與得助。 */
export function assess(chart: LiuyaoChart, kind: YongshenKind): Assessment {
  const { line, ref, hidden } = locate(chart, kind)
  const { monthZhi, dayZhi, xunkong } = chart.calendar
  const moving = !hidden && line.moving
  const month = monthState(monthZhi, ref.zhi)
  const day = dayState(dayZhi, ref.zhi)
  const strong = month !== '月破' && (['臨月', '月扶', '月生'].includes(month) || ['臨日', '日扶', '日生'].includes(day))
  const transform = moving ? (line.changed?.transform ?? null) : null
  const others = chart.lines.filter((l) => l.moving && !(l.position === line.position && !hidden))

  const hurt = [
    ...(month === '月剋' || month === '月破' ? [month] : []),
    ...(day === '日剋' ? ['日剋'] : []),
    ...(day === '日沖' && !strong && !moving ? ['日破'] : []),
    ...others.filter((l) => overcomes(l.wuxing, ref.wuxing)).map((l) => `動爻剋:${l.position}`),
    ...(transform === '回頭剋' ? ['回頭剋'] : []),
  ]
  const helped = [
    ...others.filter((l) => generates(l.wuxing, ref.wuxing)).map((l) => `動爻生:${l.position}`),
    ...(transform === '回頭生' ? ['回頭生'] : []),
  ]
  return {
    kind,
    position: line.position,
    hidden,
    zhi: ref.zhi,
    wuxing: ref.wuxing,
    liushen: line.liushen,
    moving,
    empty: xunkong.includes(ref.zhi),
    month,
    day,
    strong,
    hurt,
    helped,
    transform,
    changedEmpty: moving && (line.changed?.empty ?? false),
  }
}

// ── 斷語 ──

function fact(id: string, ruleKey: string, topic: Topic): Fact {
  const r = ruleText(ruleKey)
  return { id, statement: r.text, source: `黃金策·${r.section}`, polarity: r.polarity, topics: [topic] }
}

function strengthKey(a: Assessment): string {
  if (a.strong) return a.hurt.length > 0 ? '旺而受剋' : '有氣'
  if (a.hurt.length > 0) return '受傷'
  return a.helped.length > 0 ? '得助' : '休囚'
}

/** 用神的條件鍵（不含前綴），依序產生。 */
function yongshenConds(chart: LiuyaoChart, a: Assessment): string[] {
  const flyEmpty = chart.lines[a.position - 1].empty
  const TRANSFORM_KEY: Partial<Record<Transform, string>> = { 回頭剋: '回頭剋', 化進: '化進', 化退: '化退' }
  return [
    ...(a.hidden ? ['伏藏', ...(flyEmpty ? ['伏於空下'] : [])] : [strengthKey(a)]),
    ...(a.month === '月剋' || a.month === '月破' || a.day === '日剋' ? ['月日剋'] : []),
    ...(a.empty ? ['旬空'] : []),
    ...(a.empty && a.changedEmpty ? ['自空化空'] : []),
    ...(a.transform && TRANSFORM_KEY[a.transform] ? [TRANSFORM_KEY[a.transform] as string] : []),
    ...(a.kind !== '世爻' && a.kind !== '兄弟' ? ['本義'] : []),
  ]
}

function yongshenFacts(chart: LiuyaoChart, a: Assessment, topic: Topic): Fact[] {
  return yongshenConds(chart, a).map((cond) =>
    fact(`liuyao.yongshen.${a.kind}.${cond}`, cond === '本義' ? `yongshen.本義.${a.kind}` : `yongshen.${cond}`, topic),
  )
}

const movingOf = (chart: LiuyaoChart, q: LiuQin) => chart.lines.some((l) => l.moving && l.liuqin === q)

function monthDayHurt(chart: LiuyaoChart, l: LiuyaoLine): boolean {
  const m = monthState(chart.calendar.monthZhi, l.zhi)
  return m === '月剋' || m === '月破' || dayState(chart.calendar.dayZhi, l.zhi) === '日剋'
}

function shiyingConds(chart: LiuyaoChart): string[] {
  const shi = chart.lines[chart.shi - 1]
  const ying = chart.lines[chart.ying - 1]
  const s = step(shi.wuxing, ying.wuxing)
  return [
    ...(shi.empty && ying.empty ? ['俱空'] : []),
    ...(shi.moving ? ['世動'] : []),
    ...(ying.moving ? ['應動'] : []),
    ...(monthDayHurt(chart, shi) ? ['世受制'] : []),
    ...(monthDayHurt(chart, ying) ? ['應受傷'] : []),
    s === 2 || s === 3 ? '交爭' : '契合',
  ]
}

function guaConds(chart: LiuyaoChart, kinds: YongshenKind[]): string[] {
  const inner = chart.lines.slice(0, 3).some((l) => l.moving)
  const outer = chart.lines.slice(3).some((l) => l.moving)
  const moved = chart.lines.filter((l) => l.moving)
  return [
    ...(inner && outer ? ['內外競發'] : []),
    ...(movingOf(chart, '兄弟') && !kinds.includes('兄弟') ? ['兄動'] : []),
    ...(moved.some((l) => l.liuqin === '官鬼' && l.liushen === '玄武') ? ['玄武官'] : []),
    ...(moved.some((l) => l.liuqin === '兄弟' && l.liushen === '朱雀') ? ['朱雀兄'] : []),
  ]
}

/** 各主題專章條件。y = 主題的用神評估。 */
const TOPIC_CONDS: Record<Topic, (chart: LiuyaoChart, y: Assessment[]) => string[]> = {
  事業: (c, [g]) => {
    const fathers = c.lines.filter((l) => l.liuqin === '父母')
    return [
      ...(g.strong && !g.hidden ? ['官旺'] : []),
      ...(movingOf(c, '子孫') ? ['子動'] : []),
      ...(movingOf(c, '兄弟') ? ['兄動'] : []),
      ...(g.hidden ? ['官伏'] : []),
      ...(fathers.length > 0 && fathers.every((l) => l.empty) ? ['父空'] : []),
      ...(!c.lines.some((l) => l.moving) && c.lines[c.shi - 1].empty ? ['卦靜世空'] : []),
    ]
  },
  學業: (c, [f]) => [
    ...(f.strong && !f.hidden ? ['父旺'] : []),
    ...(movingOf(c, '妻財') ? ['財動'] : []),
    ...(movingOf(c, '子孫') ? ['子動'] : []),
    ...(f.month === '月剋' ? ['月剋父'] : []),
    ...(c.liuchong ? ['六沖'] : []),
    ...(c.liuhe ? ['六合'] : []),
    ...(c.lines.filter((l) => l.moving).length >= 4 ? ['六爻競發'] : []),
  ],
  財運: (c, [w]) => {
    const fu = assess(c, '子孫')
    const wGone = w.empty || w.hidden
    return [
      ...(w.strong && !wGone && !fu.hidden && !fu.empty ? ['財旺福興'] : []),
      ...(wGone && (fu.hidden || fu.empty) ? ['財空福絕'] : []),
      ...(w.hidden && fu.hidden ? ['財福俱無'] : []),
      ...(movingOf(c, '父母') && movingOf(c, '兄弟') ? ['父兄皆動'] : []),
      ...(w.hidden && ZHI_WUXING[c.calendar.monthZhi] === w.wuxing ? ['月帶財'] : []),
      ...(w.day === '日剋' ? ['日傷財'] : []),
    ]
  },
  感情: (c, [w, g]) => {
    const shi = c.lines[c.shi - 1]
    const ying = c.lines[c.ying - 1]
    return [
      ...(c.liuhe ? ['六合'] : []),
      ...(c.liuchong ? ['六沖'] : []),
      ...(combines(shi.zhi, ying.zhi) ? ['世應合'] : []),
      ...(generates(ying.wuxing, shi.wuxing) ? ['應生世'] : []),
      ...(overcomes(shi.wuxing, ying.wuxing) ? ['世剋應'] : []),
      ...(w.empty || g.empty ? ['財鬼空'] : []),
      ...(shi.empty && ying.empty ? ['世應俱空'] : []),
    ]
  },
  健康: (c, [z]) => {
    const g = assess(c, '官鬼')
    return [
      `鬼五行.${g.wuxing}`,
      ...(g.hidden ? ['鬼伏'] : [`鬼神.${g.liushen}`]),
      ...(z.hidden ? ['子伏'] : []),
      ...(z.empty && g.empty ? ['福鬼俱空'] : []),
      ...(movingOf(c, '子孫') && movingOf(c, '官鬼') ? ['子官皆動'] : []),
    ]
  },
  其他: () => [],
}

function annotate(chart: LiuyaoChart, focus: Focus): Fact[] {
  const topic = focus.topic
  const kinds = YONGSHEN_BY_TOPIC[topic]
  const ys = kinds.map((k) => assess(chart, k))
  const hex = hexagramByName(chart.primary.name)
  return [
    {
      id: `liuyao.hex.${hex.name}.judgment`,
      statement: hex.judgment,
      source: `周易·${hex.name}卦·卦辭`,
      polarity: null,
      topics: [topic],
    },
    ...ys.flatMap((a) => yongshenFacts(chart, a, topic)),
    ...shiyingConds(chart).map((c) => fact(`liuyao.shiying.${c}`, `shiying.${c}`, topic)),
    ...guaConds(chart, kinds).map((c) => fact(`liuyao.gua.${c}`, `gua.${c}`, topic)),
    ...TOPIC_CONDS[topic](chart, ys).map((c) => fact(`liuyao.topic.${topic}.${c}`, `topic.${topic}.${c}`, topic)),
  ]
}

export const liuyao: Engine<QuestionInput, LiuyaoChart> = {
  id: 'liuyao',
  kind: 'divination',
  version: '1.0.0',
  school: {
    method: '金錢卦：三錢擲六次，背 3 字 2，6 老陰、9 老陽為動爻',
    najia: '京房八宮納甲（渾天甲子），依《增刪卜易》八純卦納甲圖',
    liuqin: '以本宮卦五行為我；變爻、伏神六親亦以本宮論',
    shiying: '八純世六、一至五世世在變爻、遊魂世四、歸魂世三；應隔二爻',
    liushen: '依日干起初爻：甲乙青龍、丙丁朱雀、戊勾陳、己螣蛇、庚辛白虎、壬癸玄武',
    calendar: '月建依交節時刻；日辰以當地 0 時換日（不採 23 時子初換日）；lunar-javascript',
    xunkong: '日柱所在旬',
    fushen: '本卦缺的六親取本宮首卦同位爻為伏神',
    yongshen: '感情：不分問者性別，妻財、官鬼並取；事業：官鬼；財運：妻財；健康：子孫（另看官鬼論病）；學業：父母；其他：世爻',
    yongshenPick: '同類多現：持世 > 發動 > 持應 > 爻位低者；不上卦取伏神，多個取爻位低者',
    strength: '月建或日辰臨、扶、生為旺，但月破不論旺；日沖靜而不旺為日破',
    texts: '《黃金策》卜筮正宗本：總斷千金賦，及婚姻、病症、醫藥、求名、仕宦、求財章',
  },
  cast,
  annotate,
}
