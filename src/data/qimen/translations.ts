/**
 * 奇門遁甲斷語的白話譯文。
 * 由 LLM 一次產生、存檔，執行時不即時翻譯；未經人工校訂，非原典。
 */
import data from './translations.json'

export interface QimenTranslationMeta {
  translator: 'llm'
  model: string
  date: string
  source: string
  license: string
  note: string
}

export const QIMEN_TRANSLATION_META = data.meta as QimenTranslationMeta

const entries: Readonly<Record<string, string>> = data.entries

/** 譯文單位的 key：`qimen.<分類>.<鍵>`。 */
export const QIMEN_TRANSLATION_IDS: readonly string[] = Object.keys(entries)

/** Fact id `qimen.<分類>.<鍵>[.p<宮>...]`：取前三段查譯文。 */
export function translateFact(id: string): string | undefined {
  const parts = id.split('.')
  if (parts[0] !== 'qimen' || parts.length < 3) return undefined
  const key = parts.slice(0, 3).join('.')
  return Object.hasOwn(entries, key) ? entries[key] : undefined
}
