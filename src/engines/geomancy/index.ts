/**
 * 西洋土占：4 母象 → 4 女象 → 4 姪象 → 2 證人 → 1 判官，另加和解者（Reconciler）。
 * 母象由 ctx.rng 抽 16 行點數；其餘全由規則推導。
 * 宮位用 Agrippa 所述通行法：1–4 宮為母象、5–8 宮為女象、9–12 宮為姪象。
 */
import type { CastContext, Engine, Fact, Focus, QuestionInput, Rng, Topic } from '@/core/types'
import {
  CAUDA_STATEMENT,
  GEOMANCY_SOURCE,
  HOUSE_MEANINGS,
  figureById,
  figureByRows,
  type GeomancyFigure,
} from '@/data/geomancy'

export type FigureId = string

export interface GeomancyChart {
  mothers: FigureId[]
  daughters: FigureId[]
  nieces: FigureId[]
  rightWitness: FigureId
  leftWitness: FigureId
  judge: FigureId
  /** 判官加第一母象；原典無對應斷語，只列於盤 */
  reconciler: FigureId
  /** 第 1–12 宮：母象、女象、姪象依序 */
  houses: FigureId[]
}

type Rows = readonly number[]

const rowsOf = (id: FigureId): Rows => {
  const f = figureById(id)
  if (!f) throw new Error(`查無土占象：${id}`)
  return f.rows
}

const idOf = (rows: Rows): FigureId => {
  const f = figureByRows(rows)
  if (!f) throw new Error(`不是土占象：${rows.join('')}`)
  return f.id
}

/** 兩象逐行相加：點數相加為偶得雙點，為奇得單點。 */
export function addFigures(a: FigureId, b: FigureId): FigureId {
  const ra = rowsOf(a)
  const rb = rowsOf(b)
  return idOf(ra.map((n, i) => ((n + rb[i]) % 2 === 0 ? 2 : 1)))
}

/** 由四個母象推出盤上其餘各象。 */
export function chartFromMothers(mothers: FigureId[]): GeomancyChart {
  if (mothers.length !== 4) throw new Error('母象必須是 4 個')
  const mrows = mothers.map(rowsOf)
  // 第 j 個女象：由 4 個母象各自的第 j 行（由上而下）組成
  const daughters = [0, 1, 2, 3].map((j) => idOf(mrows.map((r) => r[j])))
  const [m1, m2, m3, m4] = mothers
  const [d1, d2, d3, d4] = daughters
  const nieces = [addFigures(m1, m2), addFigures(m3, m4), addFigures(d1, d2), addFigures(d3, d4)]
  const rightWitness = addFigures(nieces[0], nieces[1])
  const leftWitness = addFigures(nieces[2], nieces[3])
  const judge = addFigures(rightWitness, leftWitness)
  const reconciler = addFigures(judge, m1)
  return {
    mothers,
    daughters,
    nieces,
    rightWitness,
    leftWitness,
    judge,
    reconciler,
    houses: [...mothers, ...daughters, ...nieces],
  }
}

/** 依序抽 16 次：每個母象由上而下四行，rng() < 0.5 為單點，否則雙點。 */
export function castMothers(rng: Rng): FigureId[] {
  return [0, 1, 2, 3].map(() => idOf([0, 1, 2, 3].map(() => (rng() < 0.5 ? 1 : 2))))
}

/** 問題類別 → 所問之宮（Agrippa 對十二宮的定義）。 */
export const TOPIC_HOUSE: Record<Topic, number> = {
  感情: 7, // 婚姻、友人、爭訟
  事業: 10, // 榮譽與官職
  財運: 2, // 財產、貧富、得失
  健康: 6, // 疾病與醫藥
  學業: 9, // 遠行、信仰、夢與神聖學問
  其他: 1, // 問卜者本人與其事
}

function houseFact(fig: GeomancyFigure, house: number, id: string, topics: Topic[]): Fact | null {
  let statement = fig.houses[house - 1]
  if (fig.id === 'cauda') {
    const caput = figureById('caput')?.houses[house - 1]
    statement = `${CAUDA_STATEMENT}（Caput 在本宮：${caput}）`
  }
  if (!statement) return null
  return {
    id,
    statement,
    source: `${GEOMANCY_SOURCE}·${fig.latin}（${fig.zh}）在第${house}宮`,
    polarity: fig.polarity,
    topics,
  }
}

function annotate(chart: GeomancyChart, focus: Focus): Fact[] {
  const topics = [focus.topic]
  const house = TOPIC_HOUSE[focus.topic]
  const asked = figureById(chart.houses[house - 1])
  const judge = figureById(chart.judge)
  const first = figureById(chart.houses[0])
  if (!asked || !judge || !first) throw new Error('盤面含不存在的象')

  const facts: Fact[] = []
  const push = (f: Fact | null) => {
    if (f && !facts.some((x) => x.id === f.id)) facts.push(f)
  }
  push({
    id: `geomancy.houseMeaning.${house}`,
    statement: HOUSE_MEANINGS[house - 1],
    source: `${GEOMANCY_SOURCE}·第${house}宮所主`,
    polarity: null,
    topics,
  })
  push(houseFact(asked, house, `geomancy.house.${house}.${asked.id}`, topics))
  push(houseFact(judge, house, `geomancy.judge.${judge.id}.house.${house}`, topics))
  if (house !== 1) push(houseFact(first, 1, `geomancy.house.1.${first.id}`, topics))
  for (const fig of [judge, asked]) {
    push({
      id: `geomancy.nature.${fig.id}`,
      statement: fig.nature,
      source: `${GEOMANCY_SOURCE}·${fig.latin}（${fig.zh}）所屬`,
      polarity: fig.polarity,
      topics,
    })
  }
  return facts
}

export const geomancy: Engine<QuestionInput, GeomancyChart> = {
  id: 'geomancy',
  kind: 'divination',
  version: '1.0.0',
  school: {
    figures: '十六象依 Agrippa（偽）《Fourth Book of Occult Philosophy》Turner 英譯 1655',
    mothers: '由 ctx.rng 依序抽 16 行，每行 < 0.5 為單點、否則雙點；每個母象由上而下為火、風、水、土四行',
    derivation: '女象取各母象同一行；姪象為 1+2、3+4（母）、5+6、7+8（女）相加；右證人＝姪 1+2，左證人＝姪 3+4，判官＝兩證人相加；和解者＝判官＋第一母象',
    houses: '通行法：1–4 宮母象、5–8 宮女象、9–12 宮姪象（Agrippa 另述的占星式安置不採用）',
    topicHouse: '感情 7、事業 10、財運 2、健康 6、學業 9、其他 1；斷語取所問之宮的象、判官（Index）在該宮的斷語，並附問卜者第 1 宮',
    element: '取 Agrippa 依行星與象本性的那一組元素分配',
    reconciler: '只列於盤，原典無斷語',
  },
  cast(_input: QuestionInput, ctx: CastContext): GeomancyChart {
    return chartFromMothers(castMothers(ctx.rng))
  },
  annotate,
}
