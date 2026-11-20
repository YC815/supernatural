/**
 * 《紫微斗數全書·諸星問答論》十四主星「答曰」段的白話譯文。
 * 由 LLM 一次產生、存檔，執行時不即時翻譯；未經人工校訂，非原典。
 * 譯文以星為單位（同一星在任何宮位的原文都是同一段），產生者與日期記在 translations.json 的 meta。
 */
import data from './translations.json'

export interface ZiweiTranslationMeta {
  translator: 'llm'
  model: string
  date: string
  source: string
  license: string
  note: string
}

export const ZIWEI_TRANSLATION_META = data.meta as ZiweiTranslationMeta

const entries: Readonly<Record<string, string>> = data.entries

/** 譯文單位的 key：`ziwei.star.<星名>`。 */
export const ZIWEI_TRANSLATION_IDS: readonly string[] = Object.keys(entries)

/**
 * id 例：`ziwei.palace.命宮.star.紫微`、`ziwei.palace.財帛.borrowed.天府`。
 * 取最後一段星名查 `ziwei.star.<星名>`；也直接接受 `ziwei.star.<星名>`。
 */
export function translateFact(id: string): string | undefined {
  const parts = id.split('.')
  if (parts[0] !== 'ziwei') return undefined
  const isStar = parts.length === 3 && parts[1] === 'star'
  const isPalace = parts.length === 5 && parts[1] === 'palace' && (parts[3] === 'star' || parts[3] === 'borrowed')
  if (!isStar && !isPalace) return undefined
  const key = `ziwei.star.${parts[parts.length - 1]}`
  return Object.hasOwn(entries, key) ? entries[key] : undefined
}
