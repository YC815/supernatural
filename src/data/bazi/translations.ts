/**
 * 八字原典（《滴天髓·天干論》、《子平真詮》八格與取運）的白話譯文。
 * 由 LLM 一次產生、存檔，執行時不即時翻譯；未經人工校訂，非原典。
 * key 以原文文本單位設計（每個日主天干一筆、每個格局一筆），產生者與日期記在 translations.json 的 meta。
 */
import data from './translations.json'

export interface TranslationMeta {
  translator: 'llm'
  model: string
  date: string
  note: string
}

export const BAZI_TRANSLATION_META = data.meta as TranslationMeta

const entries: Readonly<Record<string, string>> = data.entries

// Fact id：`bazi.daymaster.<天干>`、`bazi.geju.<格局>`、`bazi.geju.<格局>.yun`，與譯文 key 相同
const FACT = /^bazi\.(daymaster\.[^.]+|geju\.[^.]+(\.yun)?)$/

/** 把 engine 的 Fact id 對應到譯文；不認得的 id 回傳 undefined。 */
export function translateFact(id: string): string | undefined {
  return FACT.test(id) && Object.hasOwn(entries, id) ? entries[id] : undefined
}

export const BAZI_TRANSLATION_IDS: readonly string[] = Object.keys(entries)
