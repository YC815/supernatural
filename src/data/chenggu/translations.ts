/**
 * 稱骨歌白話譯文，由 LLM 一次產生、存檔，執行時不即時翻譯；未經人工校訂，非原典。
 * key 與 engine 的 Fact id 一致，產生者與日期記在 translations.json 的 meta。
 */
import data from './translations.json'

export interface TranslationMeta {
  translator: 'llm'
  model: string
  date: string
  note: string
}

export const CHENGGU_TRANSLATION_META = data.meta as TranslationMeta

const entries: Readonly<Record<string, string>> = data.entries

/** id 例：`chenggu.weight.39`（三兩九錢）。 */
export function translateFact(id: string): string | undefined {
  return Object.hasOwn(entries, id) ? entries[id] : undefined
}

export const CHENGGU_TRANSLATION_IDS: readonly string[] = Object.keys(entries)
