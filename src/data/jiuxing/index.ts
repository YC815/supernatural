/**
 * 九星（洛書九宮）屬性與各宮原典斷語（《周易·說卦傳》、洛書口訣）。
 * 出處、版本、授權記在 stars.json 的 meta 欄位（JSON 不能寫註解）。
 */
import json from './stars.json'
import type { JiuxingDataset, JiuxingStar, PalaceName, PalaceText } from './types'

export type { JiuxingDataset, JiuxingStar, PalaceName, PalaceText } from './types'

const data = json as unknown as JiuxingDataset

export const JIUXING_META = data.meta
export const JIUXING_STARS: readonly JiuxingStar[] = data.stars

export function jiuxingStar(n: number): JiuxingStar {
  const s = data.stars.find((x) => x.number === n)
  if (!s) throw new Error(`無此九星：${n}`)
  return s
}

export function palaceText(p: PalaceName): PalaceText {
  return data.palaces[p]
}
