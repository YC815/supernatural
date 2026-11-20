import type { CastContext, Engine, Fact, Focus, Rng } from '@/core/types'
import { CELTIC_CROSS_POSITIONS, TAROT_CARDS, cardById } from '@/data/tarot'

export type SpreadId = 'three' | 'celtic-cross'

export interface TarotInput {
  spread: SpreadId
}

export interface TarotChart {
  spread: SpreadId
  cards: { position: string; cardId: string; reversed: boolean }[]
}

interface SpreadPosition {
  /** 位置 key，用於 TarotChart 與 Fact id */
  key: string
  /** 位置說明原文；沒有原典出處的位置為 null（不產生位置 Fact） */
  meaning: string | null
}

const WAITE = 'Waite《The Pictorial Key to the Tarot》'

/** 牌陣一律用資料表定義，新增牌陣只需加一列。 */
const SPREADS: Record<SpreadId, readonly SpreadPosition[]> = {
  // 過去／現在／未來是通行慣例，非 Waite 原典，所以沒有位置說明
  three: [
    { key: 'past', meaning: null },
    { key: 'present', meaning: null },
    { key: 'future', meaning: null },
  ],
  // Waite 的十個位置，說明原文取自資料檔
  'celtic-cross': CELTIC_CROSS_POSITIONS.map((p) => ({ key: p.key, meaning: p.text })),
}

const CELTIC_SOURCE = `${WAITE}·An Ancient Celtic Method of Divination`

/** Fisher-Yates：只用 rng，共呼叫 (n - 1) 次。 */
function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const deck = [...items]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}

function positionFact(position: string, text: string, topic: Focus['topic']): Fact {
  return {
    id: `tarot.pos.${position}.meaning`,
    statement: text,
    source: CELTIC_SOURCE,
    polarity: null,
    topics: [topic],
  }
}

function cardFact(position: string, cardId: string, reversed: boolean, topic: Focus['topic']): Fact {
  const card = cardById(cardId)
  // 原書少數牌（cups-02）沒有逆位條文，沿用正位原文並在出處註明
  const useUpright = reversed && card.reversed === null
  const statement = reversed && !useUpright ? card.reversed! : card.upright
  const side = !reversed ? '正位' : useUpright ? '逆位（原書無逆位條文，沿用正位條文）' : '逆位'
  return {
    id: `tarot.pos.${position}.card.${cardId}.${reversed ? 'reversed' : 'upright'}`,
    statement,
    source: `${WAITE}·${card.nameEn}·${side}`,
    polarity: null,
    topics: [topic],
  }
}

export const tarot: Engine<TarotInput, TarotChart> = {
  id: 'tarot',
  kind: 'divination',
  version: '1.0.0',
  school: {
    deck: 'Rider-Waite-Smith 1909',
    meanings: 'Waite《The Pictorial Key to the Tarot》1911',
    reversals: '採用',
    shuffle: 'Fisher-Yates',
  },

  cast(input: TarotInput, ctx: CastContext): TarotChart {
    const positions = SPREADS[input.spread]
    const drawn = shuffle(TAROT_CARDS, ctx.rng).slice(0, positions.length)
    return {
      spread: input.spread,
      cards: drawn.map((card, i) => ({
        position: positions[i].key,
        cardId: card.id,
        reversed: ctx.rng() < 0.5,
      })),
    }
  },

  annotate(chart: TarotChart, focus: Focus): Fact[] {
    const meanings = new Map(SPREADS[chart.spread].map((p) => [p.key, p.meaning]))
    return chart.cards.flatMap((c) => {
      const meaning = meanings.get(c.position)
      const card = cardFact(c.position, c.cardId, c.reversed, focus.topic)
      return meaning === null || meaning === undefined
        ? [card]
        : [positionFact(c.position, meaning, focus.topic), card]
    })
  },
}
