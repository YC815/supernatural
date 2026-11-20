/**
 * 稱骨歌（相傳袁天罡）歌訣與年月日時骨重表。
 * 出處、版本、授權記在各 JSON 的 meta 欄位（JSON 不能寫註解）。
 */
import poemsJson from './poems.json'
import weightsJson from './weights.json'
import type { ChengguPoem, ChengguPoemDataset, ChengguWeightDataset } from './types'

export type { ChengguPoem, ChengguPoemDataset, ChengguWeightDataset } from './types'

const poems = poemsJson as unknown as ChengguPoemDataset
const weights = weightsJson as unknown as ChengguWeightDataset

export const CHENGGU_POEM_META = poems.meta
export const CHENGGU_WEIGHT_META = weights.meta
export const CHENGGU_POEMS: readonly ChengguPoem[] = poems.entries
export const CHENGGU_WEIGHTS = weights

const byWeight = new Map(CHENGGU_POEMS.map((p) => [p.weight, p]))

export function hasChengguPoem(weight: number): boolean {
  return byWeight.has(weight)
}

export function chengguPoem(weight: number): ChengguPoem {
  const p = byWeight.get(weight)
  if (!p) throw new Error(`無此骨重歌訣：${weight} 錢`)
  return p
}
