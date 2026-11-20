import type { CastContext, Engine, Fact, Focus, QuestionInput } from '@/core/types'
import { hexagramByCounts, hexagramByNumber } from '@/data/lingqi'

/** 12 枚棋子依序：上 ×4、中 ×4、下 ×4。true 表示朝「字」面。 */
export type Pieces = readonly boolean[]

export interface LingqiChart {
  /** 12 枚棋子擲出的面，順序見 Pieces */
  pieces: boolean[]
  /** 朝字面的上／中／下棋子數，各 0–4 */
  counts: { up: number; mid: number; down: number }
  /** 卦序 1–125 */
  number: number
  /** 卦名原字，例：'大通卦' */
  name: string
  /** 棋子組合，例：'一上一中一下' */
  key: string
}

const GROUP_SIZE = 4

/** 每枚棋子各用一次 rng：< 0.5 為朝字面。 */
export function throwPieces(rng: () => number): boolean[] {
  return Array.from({ length: GROUP_SIZE * 3 }, () => rng() < 0.5)
}

/** 12 枚棋子的面 → 卦。 */
export function chartFromPieces(pieces: Pieces): LingqiChart {
  if (pieces.length !== GROUP_SIZE * 3) throw new Error(`靈棋經要 12 枚棋子，收到 ${pieces.length}`)
  const [up, mid, down] = [0, 1, 2].map(
    (g) => pieces.slice(g * GROUP_SIZE, (g + 1) * GROUP_SIZE).filter(Boolean).length,
  )
  const hex = hexagramByCounts(up, mid, down)
  if (!hex) throw new Error(`查無卦象：${up}/${mid}/${down}`)
  return { pieces: [...pieces], counts: { up, mid, down }, number: hex.number, name: hex.name, key: hex.key }
}

export const lingqi: Engine<QuestionInput, LingqiChart> = {
  id: 'lingqi',
  kind: 'divination',
  version: '1.0.0',
  school: {
    method: '擲 12 枚棋子（上、中、下各 4 枚），各組以朝字面的枚數定卦',
    hexagrams: '靈棋經 125 卦（維基文庫本）',
    draw: '每枚棋子獨立擲，字面與背面機率各半，故各卦機率不均等',
  },

  cast(_input: QuestionInput, ctx: CastContext): LingqiChart {
    return chartFromPieces(throwPieces(ctx.rng))
  },

  annotate(chart: LingqiChart, focus: Focus): Fact[] {
    const hex = hexagramByNumber(chart.number)
    if (!hex) throw new Error(`查無第 ${chart.number} 卦`)
    const topics = [focus.topic]
    const base = (kind: string, statement: string, label: string): Fact => ({
      id: `lingqi.gua.${hex.number}.${kind}`,
      statement,
      source: `靈棋經·${hex.name}${hex.image ? `（${hex.image}）` : ''}·${label}`,
      polarity: null,
      topics,
    })
    return [
      base('xiang', hex.xiang, '象曰'),
      base('shi', hex.shi, '詩曰'),
      ...(hex.shiAlt ? [base('shi2', hex.shiAlt, '又')] : []),
    ]
  },
}
