import { PERSONA_LIMITS, SHARE_LIMITS, type PersonaCard, type ShareCard } from './schemas'

/** 以字元計長度：一個中文字、標點、emoji 都算 1。 */
export const charLength = (text: string) => Array.from(text.trim()).length

/** 原問題塞得下就用原文，不讓模型改寫使用者的話。 */
export const questionFits = (text: string) => charLength(text) <= SHARE_LIMITS.question

type Field = [name: string, text: string, max: number]

/** 超過字數上限的欄位描述（給模型看的回饋）；空陣列代表都塞得下。 */
function overflow(fields: Field[]): string[] {
  return fields
    .filter(([, text, max]) => charLength(text) > max)
    .map(([field, text, max]) => `${field} ${charLength(text)} 字（上限 ${max}）`)
}

export function shareCardOverflow(card: ShareCard, originalQuestion: string): string[] {
  const checks: Field[] = [
    ['headline', card.headline, SHARE_LIMITS.headline],
    ...card.points.map((p, i): Field => [`points[${i}]`, p.text, SHARE_LIMITS.point]),
    ['advice', card.advice.text, SHARE_LIMITS.advice],
  ]
  if (!questionFits(originalQuestion)) checks.unshift(['question', card.question, SHARE_LIMITS.question])
  return overflow(checks)
}

export function personaCardOverflow(card: PersonaCard): string[] {
  return overflow([
    ['headline', card.headline, PERSONA_LIMITS.headline],
    ...card.traits.map((t, i): Field => [`traits[${i}]`, t.text, PERSONA_LIMITS.trait]),
    ['advice', card.advice.text, PERSONA_LIMITS.advice],
  ])
}

function clamp(text: string, max: number): string {
  const chars = Array.from(text.trim())
  return chars.length <= max ? chars.join('') : `${chars.slice(0, max - 1).join('')}…`
}

/** 收尾：短問題換回原文，所有欄位保證不超過上限。 */
export function finalizeShareCard(card: ShareCard, originalQuestion: string): ShareCard {
  const L = SHARE_LIMITS
  return {
    question: questionFits(originalQuestion) ? originalQuestion.trim() : clamp(card.question, L.question),
    headline: clamp(card.headline, L.headline),
    points: card.points.map((p) => ({ ...p, text: clamp(p.text, L.point) })),
    advice: { ...card.advice, text: clamp(card.advice.text, L.advice) },
  }
}

export function finalizePersonaCard(card: PersonaCard): PersonaCard {
  const L = PERSONA_LIMITS
  return {
    headline: clamp(card.headline, L.headline),
    traits: card.traits.map((t) => ({ ...t, text: clamp(t.text, L.trait) })),
    advice: { ...card.advice, text: clamp(card.advice.text, L.advice) },
  }
}
