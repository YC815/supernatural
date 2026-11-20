/**
 * 塔羅（Waite《The Pictorial Key to the Tarot》）牌義與凱爾特十字位置說明的白話譯文。
 * 由 LLM 一次產生、存檔，執行時不即時翻譯；未經人工校訂，非原典。
 * key 以原文文本單位設計（每張牌正位、逆位各一筆，每個位置說明一筆），產生者與日期記在 translations.json 的 meta。
 */
import data from './translations.json'

export interface TranslationMeta {
  translator: 'llm'
  model: string
  date: string
  note: string
}

export const TAROT_TRANSLATION_META = data.meta as TranslationMeta

const entries: Readonly<Record<string, string>> = data.entries

// Fact id：`tarot.pos.<位置>.card.<cardId>.<upright|reversed>`、`tarot.pos.<位置>.meaning`
const CARD_FACT = /^tarot\.pos\.[^.]+\.card\.([^.]+)\.(upright|reversed)$/
const POS_FACT = /^tarot\.pos\.([^.]+)\.meaning$/

function lookup(key: string): string | undefined {
  return Object.hasOwn(entries, key) ? entries[key] : undefined
}

/**
 * 把 engine 的 Fact id 對應到譯文；不認得的 id 回傳 undefined。
 * 原書無逆位條文的牌（cups-02），其逆位 Fact 沿用正位原文，故退回正位譯文。
 */
export function translateFact(id: string): string | undefined {
  const card = CARD_FACT.exec(id)
  if (card) {
    const [, cardId, side] = card
    const own = lookup(`tarot.card.${cardId}.${side}`)
    return own ?? (side === 'reversed' ? lookup(`tarot.card.${cardId}.upright`) : undefined)
  }
  const pos = POS_FACT.exec(id)
  return pos ? lookup(`tarot.pos.${pos[1]}.meaning`) : undefined
}

export const TAROT_TRANSLATION_IDS: readonly string[] = Object.keys(entries)
