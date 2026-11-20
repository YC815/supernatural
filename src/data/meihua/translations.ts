/**
 * 《梅花易數》體用斷語的白話譯文。
 * 由 LLM 一次產生、存檔，執行時不即時翻譯；未經人工校訂，非原典。
 * 譯文以體用關係為單位；動爻爻辭的 Fact id（meihua.hex.<卦名>.yao.<位>）對應到 iching 的譯文。
 */
import { translateFact as translateIching } from '@/data/iching/translations'
import data from './translations.json'

export interface MeihuaTranslationMeta {
  translator: 'llm'
  model: string
  date: string
  source: string
  license: string
  note: string
}

export const MEIHUA_TRANSLATION_META = data.meta as MeihuaTranslationMeta

const entries: Readonly<Record<string, string>> = data.entries

/** 譯文單位的 key：`meihua.tiyong.<關係>`。 */
export const MEIHUA_TRANSLATION_IDS: readonly string[] = Object.keys(entries)

/**
 * 支援的 Fact id：
 * - `meihua.tiyong.<scope>.<關係>`（scope 不影響譯文，取最後一段關係）
 * - `meihua.hex.<卦名>.yao.<位>`（沿用 `iching.hex.<卦名>.yao.<位>` 的譯文）
 */
export function translateFact(id: string): string | undefined {
  const parts = id.split('.')
  if (parts[0] !== 'meihua') return undefined
  if (parts[1] === 'tiyong' && parts.length === 4) {
    const key = `meihua.tiyong.${parts[3]}`
    return Object.hasOwn(entries, key) ? entries[key] : undefined
  }
  if (parts[1] === 'hex' && parts.length === 5 && parts[3] === 'yao') {
    return translateIching(`iching.hex.${parts[2]}.yao.${parts[4]}`)
  }
  return undefined
}
