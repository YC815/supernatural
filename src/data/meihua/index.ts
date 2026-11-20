/**
 * 《梅花易數》卷二「體用總訣」體用五種關係的斷語。
 * 出處、版本、授權記在 tiyong.json 的 meta 欄位（JSON 不能寫註解）。
 */
import dataset from './tiyong.json'
import type { TiyongDataset, TiyongEntry, TiyongRelation } from './types'

export type { TiyongDataset, TiyongEntry, TiyongRelation } from './types'

const data = dataset as unknown as TiyongDataset

export const TIYONG_META = data.meta

export const TIYONG_RELATIONS = data.relations

export function tiyongText(relation: TiyongRelation): TiyongEntry {
  return data.relations[relation]
}
