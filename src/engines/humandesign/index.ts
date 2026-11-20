import type { BirthInput, Engine, Fact, Focus } from '@/core/types'
import { CENTER_ZH, HD_TEXT_SOURCE, hdText, type CenterId } from '@/data/humandesign'
import { hexagramByNumber } from '@/data/iching'
import {
  ANGLE_ZH,
  HD_BODIES,
  activations,
  bodygraph,
  designInstant,
  type Activation,
  type Bodygraph,
  type Channel,
  type Cross,
  type HdAuthority,
  type HdBody,
  type HdDefinition,
  type HdType,
  type Profile,
} from './calc'

export {
  ANGLE_ZH,
  AUTHORITY_ZH,
  DEFINITION_ZH,
  HD_BODIES,
  HD_BODY_ZH,
  TYPE_ZH,
  activationOf,
  designInstant,
  trueNorthNode,
} from './calc'
export type { Activation, Channel, Cross, HdAngle, HdAuthority, HdBody, HdDefinition, HdType, Profile } from './calc'

export interface HdActivation extends Activation {
  /** 時辰不詳時，若當地整天內閘門與爻都不變為 true；時辰已知恆為 true */
  stable: boolean
}

export interface HumanDesignChart {
  /** 出生瞬間（UTC ISO）＝個性（Personality）時刻 */
  instant: string
  /** 設計（Design）時刻：太陽黃經回推 88°（UTC ISO） */
  designInstant: string
  timeKnown: boolean
  personality: Record<HdBody, HdActivation>
  design: Record<HdBody, HdActivation>
  /** 已啟動閘門（時辰不詳時只列整天都啟動的） */
  gates: number[]
  /** 已定義通道（時辰不詳時只列整天都成立的） */
  channels: Channel[]
  /** 時辰不詳時，當天某些時刻才成立的通道；時辰已知恆為空 */
  possibleChannels: Channel[]
  /** 已定義中心（時辰不詳時只列整天都定義的） */
  definedCenters: CenterId[]
  /** 以下各項在時辰不詳且當天內會變動時為 null */
  type: HdType | null
  authority: HdAuthority | null
  definition: HdDefinition | null
  profile: Profile | null
  cross: Cross | null
}

const HOUR_MS = 3600000

function graphAt(birth: Date) {
  const design = designInstant(birth)
  const p = activations(birth)
  const d = activations(design)
  return { design, p, d, graph: bodygraph(p, d) }
}

const same = <T>(values: readonly T[]): T | null => {
  const key = JSON.stringify(values[0])
  return values.every((v) => JSON.stringify(v) === key) ? values[0] : null
}

const channelKey = (c: Channel) => c.gates.join('-')

/**
 * 時辰不詳：以當地正午（normalizeBirth 的慣例）為代表排盤，
 * 另在當地當天 00:00–23:59 每小時取樣，只保留整天不變的結論。
 */
function cast(input: BirthInput): HumanDesignChart {
  const birth = new Date(input.instant)
  const main = graphAt(birth)

  const samples: Bodygraph[] = [main.graph]
  const actsP = [main.p]
  const actsD = [main.d]
  if (!input.timeKnown) {
    const start = birth.getTime() - 12 * HOUR_MS
    const offsets = [...Array.from({ length: 24 }, (_, h) => h * HOUR_MS), 24 * HOUR_MS - 60000]
    for (const off of offsets) {
      const s = graphAt(new Date(start + off))
      samples.push(s.graph)
      actsP.push(s.p)
      actsD.push(s.d)
    }
  }

  const stableOf = (all: (typeof main.p)[], b: HdBody) =>
    all.every((a) => a[b].gate === all[0][b].gate && a[b].line === all[0][b].line)
  const tag = (all: (typeof main.p)[]) =>
    Object.fromEntries(HD_BODIES.map((b) => [b, { ...all[0][b], stable: stableOf(all, b) }])) as Record<
      HdBody,
      HdActivation
    >

  const inAll = <T>(pick: (g: Bodygraph) => readonly T[], key: (x: T) => string) => {
    const keys = samples.map((g) => new Set(pick(g).map(key)))
    return pick(main.graph).filter((x) => keys.every((k) => k.has(key(x))))
  }
  const channels = inAll((g) => g.channels, channelKey)
  const fixed = new Set(channels.map(channelKey))
  const possible = new Map<string, Channel>()
  for (const g of samples) for (const c of g.channels) if (!fixed.has(channelKey(c))) possible.set(channelKey(c), c)

  return {
    instant: birth.toISOString(),
    designInstant: main.design.toISOString(),
    timeKnown: input.timeKnown,
    personality: tag(actsP),
    design: tag(actsD),
    gates: inAll((g) => g.gates, String),
    channels,
    possibleChannels: [...possible.values()].sort((a, b) => a.gates[0] - b.gates[0] || a.gates[1] - b.gates[1]),
    definedCenters: inAll((g) => g.definedCenters, String),
    type: same(samples.map((g) => g.type)),
    authority: same(samples.map((g) => g.authority)),
    definition: same(samples.map((g) => g.definition)),
    profile: same(samples.map((g) => g.profile)),
    cross: same(samples.map((g) => g.cross)),
  }
}

function textFact(id: string, key: string, topic: Focus['topic'], prefix = ''): Fact {
  return { id, statement: prefix + hdText(key), source: HD_TEXT_SOURCE, polarity: null, topics: [topic] }
}

/** 閘門與易經卦同號（文王卦序）；爻辭依人類圖的爻對應卦的同位爻。 */
function gateFact(id: string, gate: number, line: number | null, label: string, topic: Focus['topic']): Fact {
  const h = hexagramByNumber(gate)
  const yao = line ? h.yao[line - 1] : null
  const yaoText = yao ? `　爻辭（${yao.label}）：${yao.text}` : ''
  return {
    id,
    statement: `${label}閘門 ${gate}${line ? `.${line}` : ''} 對應《周易》第 ${gate} 卦〈${h.name}〉。卦辭：${h.judgment}${yaoText}`,
    source: `周易·${h.name}卦${yao ? `·${yao.label}` : ''}（閘門與文王卦序同號）`,
    polarity: null,
    topics: [topic],
  }
}

function channelFact(c: Channel, topic: Focus['topic']): Fact {
  const [a, b] = c.gates
  const [ha, hb] = [hexagramByNumber(a), hexagramByNumber(b)]
  return {
    id: `humandesign.channel.${a}-${b}`,
    statement:
      `通道 ${a}-${b} 連結${CENTER_ZH[c.centers[0]]}與${CENTER_ZH[c.centers[1]]}。` +
      `閘門 ${a} 對應《周易》〈${ha.name}〉：${ha.judgment}　` +
      `閘門 ${b} 對應《周易》〈${hb.name}〉：${hb.judgment}`,
    source: `周易·${ha.name}卦、${hb.name}卦 卦辭（閘門與文王卦序同號）`,
    polarity: null,
    topics: [topic],
  }
}

function annotate(chart: HumanDesignChart, focus: Focus): Fact[] {
  const t = focus.topic
  const facts: Fact[] = []
  if (chart.type) {
    facts.push(textFact(`humandesign.type.${chart.type}`, `type.${chart.type}`, t))
    facts.push(textFact(`humandesign.strategy.${chart.type}`, `strategy.${chart.type}`, t))
  }
  if (chart.authority) facts.push(textFact(`humandesign.authority.${chart.authority}`, `authority.${chart.authority}`, t))
  if (chart.profile) {
    const { personality: p, design: d, label } = chart.profile
    facts.push({
      id: `humandesign.profile.${p}-${d}`,
      statement: `人生角色 ${label}。個性（意識）面${hdText(`line.${p}`)}設計（潛意識）面${hdText(`line.${d}`)}`,
      source: HD_TEXT_SOURCE,
      polarity: null,
      topics: [t],
    })
  }
  if (chart.definition) facts.push(textFact(`humandesign.definition.${chart.definition}`, `definition.${chart.definition}`, t))
  for (const c of chart.definedCenters) facts.push(textFact(`humandesign.center.${c}`, `center.${c}`, t))
  for (const c of chart.channels) facts.push(channelFact(c, t))
  for (const side of ['personality', 'design'] as const) {
    const sun = chart[side].Sun
    if (!sun.stable) continue
    const label = side === 'personality' ? '個性太陽' : '設計太陽'
    facts.push(gateFact(`humandesign.sun.${side}.${sun.gate}.${sun.line}`, sun.gate, sun.line, label, t))
  }
  if (chart.cross) {
    const [ps, pe, ds, de] = chart.cross.gates
    facts.push(
      textFact(
        `humandesign.cross.${chart.cross.angle}`,
        `angle.${chart.cross.angle}`,
        t,
        `輪迴交叉：${ANGLE_ZH[chart.cross.angle]} ${ps}/${pe} | ${ds}/${de}（個性太陽／地球 | 設計太陽／地球）。`,
      ),
    )
  }
  return facts
}

export const humandesign: Engine<BirthInput, HumanDesignChart> = {
  id: 'humandesign',
  kind: 'natal',
  version: '1.0.0',
  school: {
    zodiac: 'tropical',
    design: '太陽視黃經回推 88°（非 88 天）',
    nodes: '真交點（密切軌道）',
    gateWheel: '閘門 41 起於水瓶 2°00′（黃經 302°），每閘 5.625°、每爻 0.9375°',
    bodies: '日、地、月、南北交、水金火木土天海冥（13 體）',
    ephemeris: 'astronomy-engine',
    text: '類型／策略／權威／角色／中心／定義為自撰白話（LLM）；閘門對照《周易》卦辭爻辭',
  },
  cast,
  annotate,
}
