/**
 * 《紫微斗數全書》諸星問答論：十四主星各自的「答曰」段。
 * 出處、版本、授權記在 stars.json 的 meta 欄位（JSON 不能寫註解）。
 */
import dataset from './stars.json'
import type { ZiweiStarDataset, ZiweiStarText } from './types'

export type { MajorStarName, ZiweiStarDataset, ZiweiStarText } from './types'

const data = dataset as unknown as ZiweiStarDataset

export const ZIWEI_STAR_META = data.meta

export const ZIWEI_STARS: readonly ZiweiStarText[] = data.stars

const byName = new Map<string, ZiweiStarText>(ZIWEI_STARS.map((s) => [s.name, s]))

/** 查不到回傳 undefined（輔星、雜曜沒有收錄）。 */
export function starText(name: string): ZiweiStarText | undefined {
  return byName.get(name)
}
