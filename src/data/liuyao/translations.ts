/**
 * 六爻《黃金策》斷語的白話譯文。
 * 由 LLM 一次產生、存檔，執行時不即時翻譯；未經人工校訂，非原典。產生者與日期記在 translations.json 的 meta。
 * 譯文以原文段落為單位（liuyao.para.<章名>.<段序>）；Fact id 先經 HUANGJINCE_RULES 對到段落再查譯文。
 */
import { translateFact as translateIching } from '@/data/iching/translations'
import { HUANGJINCE_RULES } from './index'
import data from './translations.json'

export interface LiuyaoTranslationMeta {
  translator: 'llm'
  model: string
  date: string
  source: string
  license: string
  note: string
}

export const LIUYAO_TRANSLATION_META = data.meta as LiuyaoTranslationMeta

const entries: Readonly<Record<string, string>> = data.entries

export const LIUYAO_TRANSLATION_IDS: readonly string[] = Object.keys(entries)

function paragraphText(ruleKey: string): string | undefined {
  if (!Object.hasOwn(HUANGJINCE_RULES, ruleKey)) return undefined
  const key = `liuyao.para.${HUANGJINCE_RULES[ruleKey].paragraph}`
  return Object.hasOwn(entries, key) ? entries[key] : undefined
}

/**
 * 支援的 Fact id：
 * - `liuyao.hex.<卦名>.judgment`（沿用 iching 譯文）
 * - `liuyao.yongshen.<用神>.<條件>`；`liuyao.yongshen.<六親>.本義` 對到規則 `yongshen.本義.<六親>`
 * - `liuyao.shiying.<條件>`、`liuyao.gua.<條件>`、`liuyao.topic.<主題>.<條件>…`（id 去掉 `liuyao.` 即規則 key）
 */
export function translateFact(id: string): string | undefined {
  const parts = id.split('.')
  if (parts[0] !== 'liuyao') return undefined
  if (parts[1] === 'hex' && parts.length === 4 && parts[3] === 'judgment') {
    return translateIching(`iching.hex.${parts[2]}.judgment`)
  }
  if (parts[1] === 'yongshen' && parts.length >= 4) {
    const cond = parts.slice(3).join('.')
    return paragraphText(`yongshen.${cond}`) ?? paragraphText(`yongshen.${cond}.${parts[2]}`)
  }
  return paragraphText(parts.slice(1).join('.'))
}
