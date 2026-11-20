/**
 * 人類圖類型、策略、內在權威、人生角色各爻、九大中心、定義、輪迴交叉角度的白話說明。
 * 出處：自撰（LLM 產生，translator: 'llm'），非人類圖官方文本；產生者、日期、授權記在 texts.json 的 meta。
 */
import data from './texts.json'

export interface HumanDesignTextMeta {
  translator: 'llm'
  model: string
  date: string
  source: string
  license: string
  note: string
}

export const HD_TEXT_META = data.meta as HumanDesignTextMeta

const entries: Readonly<Record<string, string>> = data.entries

/** Fact.source 統一用這個字串。 */
export const HD_TEXT_SOURCE = '自撰白話說明（LLM 產生，非人類圖官方文本）'

export const HD_TEXT_KEYS: readonly string[] = Object.keys(entries)

/** key 例：`type.projector`、`authority.emotional`、`line.5`、`center.g`。 */
export function hdText(key: string): string {
  if (!Object.hasOwn(entries, key)) throw new Error(`找不到人類圖說明：${key}`)
  return entries[key]
}
