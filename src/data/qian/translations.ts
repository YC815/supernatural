/**
 * 觀音一百籤（籤詩、解曰、典故題名）的白話譯文。
 * 由 LLM 一次產生、存檔，執行時不即時翻譯；未經人工校訂，非原典。
 * key 與 engine 的 Fact id 一致，產生者與日期記在 translations.json 的 meta。
 */
import data from './translations.json'

export interface QianTranslationMeta {
  translator: 'llm'
  model: string
  date: string
  source: string
  license: string
  note: string
}

export const QIAN_TRANSLATION_META = data.meta as QianTranslationMeta

const entries: Readonly<Record<string, string>> = data.entries

/** id 例：`qian.lot.1.poem`、`qian.lot.1.explanation`、`qian.lot.1.story`。 */
export function translateFact(id: string): string | undefined {
  return Object.hasOwn(entries, id) ? entries[id] : undefined
}

export const QIAN_TRANSLATION_IDS: readonly string[] = Object.keys(entries)
