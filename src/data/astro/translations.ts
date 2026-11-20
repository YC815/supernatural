/**
 * Lilly《Christian Astrology》十二宮與七星性質原文的白話譯文，natal 與 horary 兩個 engine 共用。
 * 由 LLM 一次產生、存檔，執行時不即時翻譯；未經人工校訂，非原典。
 * key 以原文文本單位設計（每宮一筆、每星一筆），產生者與日期記在 translations.json 的 meta。
 */
import data from './translations.json'

export interface TranslationMeta {
  translator: 'llm'
  model: string
  date: string
  note: string
}

export const ASTRO_TRANSLATION_META = data.meta as TranslationMeta

const entries: Readonly<Record<string, string>> = data.entries

// Fact id：
//   宮：`natal.house.<n>`、`horary.house.<n>`
//   星：`natal.house.<n>.planet.<P>`、`natal.house.<n>.ruler.<P>`、`natal.luminary.<P>`、
//       `horary.significator.querent|quesited.<P>`
const HOUSE_FACT = /^(?:natal|horary)\.house\.(\d+)$/
const PLANET_FACT =
  /^(?:natal\.house\.\d+\.(?:planet|ruler)|natal\.luminary|horary\.significator\.(?:querent|quesited))\.([A-Za-z]+)$/

function lookup(key: string): string | undefined {
  return Object.hasOwn(entries, key) ? entries[key] : undefined
}

/** 把 engine 的 Fact id 對應到譯文；不認得的 id 回傳 undefined。 */
export function translateFact(id: string): string | undefined {
  const house = HOUSE_FACT.exec(id)
  if (house) return lookup(`astro.house.${Number(house[1])}`)
  const planet = PLANET_FACT.exec(id)
  return planet ? lookup(`astro.planet.${planet[1]}`) : undefined
}

export const ASTRO_TRANSLATION_IDS: readonly string[] = Object.keys(entries)
