/**
 * 生肖與流年太歲：地支關係表與民間通行斷語。
 * 出處、版本、授權記在 relations.json 的 meta 欄位（JSON 不能寫註解）。
 * 斷語為本專案概括的通行說法，不是古籍原文。
 */
import json from './relations.json'
import type { ShengxiaoDataset } from './types'

export type { ShengxiaoDataset, TaisuiRelationKey, TaisuiText } from './types'

const data = json as unknown as ShengxiaoDataset

export const SHENGXIAO_META = data.meta
export const SHENGXIAO_DATA = data
export const TAISUI_SOURCE = '民間太歲習俗（通行說法，無單一出處）'
