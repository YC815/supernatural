import raw from './cards.json'
import type { CelticCrossPosition, TarotCard, TarotData, TarotMeta } from './types'

export type { CelticCrossPosition, TarotCard, TarotMeta, TarotSuit } from './types'

const data = raw as TarotData

export const TAROT_META: TarotMeta = data.meta
export const TAROT_CARDS: readonly TarotCard[] = data.cards
export const CELTIC_CROSS_POSITIONS: readonly CelticCrossPosition[] = data.celticCross

const byId = new Map(TAROT_CARDS.map((c) => [c.id, c]))

export function cardById(id: string): TarotCard {
  const card = byId.get(id)
  if (!card) throw new Error(`未知的塔羅牌 id：${id}`)
  return card
}
