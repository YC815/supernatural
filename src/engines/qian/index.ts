import type { CastContext, Engine, Fact, Focus, Polarity, Rng } from '@/core/types'
import { lotByNumber } from '@/data/qian'

export type QianInput = Record<string, never>
export type Bei = '聖筊' | '笑筊' | '陰筊'

export interface QianChart {
  /** 請示的每一擲，最後一筆必為聖筊 */
  ask: Bei[]
  /** 每一輪抽到的籤與確認筊，最後一筆 confirm 必為聖筊 */
  draws: { lot: number; confirm: Bei }[]
  /** 定籤 = draws 最後一筆的 lot */
  lot: number
}

/** 重抽輪數上限。機率 2^-50，只為保證函式終止。 */
const MAX_DRAWS = 50

/** 兩片筊各自 rng < 0.5 為平面朝上。一平一凸聖筊、兩平笑筊、兩凸陰筊。 */
export function throwBei(rng: Rng): Bei {
  const flatCount = Number(rng() < 0.5) + Number(rng() < 0.5)
  return (['陰筊', '聖筊', '笑筊'] as const)[flatCount]
}

/** 籤詩等級字首 → 吉凶 */
const GRADE_POLARITY: Record<string, Polarity> = { 上: '吉', 中: '平', 下: '凶' }

export function drawLot(rng: Rng): number {
  return Math.floor(rng() * 100) + 1
}

/** 請示：擲到聖筊為止。 */
function ask(rng: Rng): Bei[] {
  const throws: Bei[] = []
  do {
    throws.push(throwBei(rng))
  } while (throws[throws.length - 1] !== '聖筊')
  return throws
}

/** 抽籤並擲筊確認；不過就重抽，不用重新請示。 */
function draw(rng: Rng): QianChart['draws'] {
  const draws: QianChart['draws'] = []
  while (draws.length < MAX_DRAWS) {
    const lot = drawLot(rng)
    const confirm = throwBei(rng)
    draws.push({ lot, confirm })
    if (confirm === '聖筊') return draws
  }
  throw new Error(`重抽超過 ${MAX_DRAWS} 輪仍未得聖筊`)
}

/** 依儀式實際過程組盤；請示與定籤的最後一筊都必須是聖筊。 */
export function chartFromRitual(askThrows: Bei[], draws: QianChart['draws']): QianChart {
  if (askThrows.length === 0 || askThrows[askThrows.length - 1] !== '聖筊') {
    throw new Error('請示的最後一擲必須是聖筊')
  }
  if (draws.length === 0 || draws[draws.length - 1].confirm !== '聖筊') {
    throw new Error('定籤的最後一筊必須是聖筊')
  }
  return { ask: askThrows, draws, lot: draws[draws.length - 1].lot }
}

export const qian: Engine<QianInput, QianChart> = {
  id: 'qian',
  kind: 'divination',
  version: '1.0.0',
  school: {
    lots: '觀音一百籤',
    bei: '先擲筊請示得聖筊，抽籤後再擲一筊確認，聖筊定籤、否則重抽',
    draw: '均勻抽 1–100',
  },

  cast(_input: QianInput, ctx: CastContext): QianChart {
    const askThrows = ask(ctx.rng)
    const draws = draw(ctx.rng)
    return chartFromRitual(askThrows, draws)
  },

  annotate(chart: QianChart, focus: Focus): Fact[] {
    const data = lotByNumber(chart.lot)
    if (!data) throw new Error(`查無第 ${chart.lot} 籤`)
    const n = data.number
    const topics = [focus.topic]
    const polarity: Polarity | null = (data.grade && GRADE_POLARITY[data.grade[0]]) || null
    const base = (kind: string, statement: string, label: string): Fact => ({
      id: `qian.lot.${n}.${kind}`,
      statement,
      source: `觀音一百籤·第${n}籤·${label}`,
      polarity,
      topics,
    })
    const extras: [string, string | undefined, string][] = [
      ['explanation', data.explanation, '解曰'],
      ['story', data.story, '典故'],
    ]
    return [
      base('poem', data.poem.join('，'), '籤詩'),
      ...extras.flatMap(([kind, text, label]) => (text ? [base(kind, text, label)] : [])),
    ]
  },
}
