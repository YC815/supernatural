import type { CastContext, Engine, Fact, Focus, QuestionInput, Rng } from '@/core/types'
import { LENORMAND_CARDS, lenormandCardById } from '@/data/lenormand'

export interface LenormandChart {
  spread: 'line5'
  /** position 為 pos1..pos5，依抽牌順序由左至右 */
  cards: { position: string; cardId: string }[]
}

const POSITIONS = ['pos1', 'pos2', 'pos3', 'pos4', 'pos5'] as const

/** Fisher-Yates：只用 rng，共呼叫 (n - 1) 次。 */
function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const deck = [...items]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}

export const lenormand: Engine<QuestionInput, LenormandChart> = {
  id: 'lenormand',
  kind: 'divination',
  version: '1.0.0',
  school: {
    deck: 'Petit Lenormand 36 張',
    meanings: '傳統關鍵詞（1846 Philippe 說明書傳統；措辭為 LLM 整理，非原文）',
    spread: '五張一線（由左至右依序讀）',
    reversals: '無',
    shuffle: 'Fisher-Yates',
  },

  cast(_input: QuestionInput, ctx: CastContext): LenormandChart {
    const drawn = shuffle(LENORMAND_CARDS, ctx.rng).slice(0, POSITIONS.length)
    return {
      spread: 'line5',
      cards: drawn.map((c, i) => ({ position: POSITIONS[i], cardId: c.id })),
    }
  },

  annotate(chart: LenormandChart, focus: Focus): Fact[] {
    return chart.cards.map((c) => {
      const card = lenormandCardById(c.cardId)
      return {
        id: `lenormand.pos.${c.position}.card.${c.cardId}`,
        statement: card.statement,
        source: `Petit Lenormand·${card.number}. ${card.nameEn}（傳統關鍵詞，非 1846 原文）`,
        polarity: card.polarity,
        topics: [focus.topic],
      }
    })
  },
}
