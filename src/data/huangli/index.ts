/**
 * 黃曆宜忌用語（簡繁對照）與二十八星宿值日歌。
 * 出處、版本、授權記在各 JSON 的 meta 欄位（JSON 不能寫註解）。
 * 逐日宜忌本身由 lunar-javascript（MIT）計算，資料來源見 meta.source。
 */
import termsJson from './terms.json'
import xiuJson from './xiu.json'
import type { TermsDataset, XiuDataset, XiuInfo } from './types'

export type { HuangliMeta, TermsDataset, XiuDataset, XiuInfo } from './types'

const terms = termsJson as unknown as TermsDataset
const xiu = xiuJson as unknown as XiuDataset

export const HUANGLI_META = terms.meta
export const HUANGLI_TERMS = terms.terms
export const HUANGLI_XIU = xiu.xiu

export const HUANGLI_SOURCE = '協紀辨方書·逐日宜忌（經 lunar-javascript 整理）'
export const XIU_SOURCE = '二十八宿值日歌（通書）'

/** 簡體宜忌用語轉繁體；表中沒有就原樣回傳。 */
export function termTrad(simplified: string): string {
  return Object.hasOwn(terms.terms, simplified) ? terms.terms[simplified] : simplified
}

export function zhixingTrad(simplified: string): string {
  return Object.hasOwn(terms.zhixing, simplified) ? terms.zhixing[simplified] : simplified
}

export function xiuInfo(name: string): XiuInfo {
  const v = xiu.xiu[name]
  if (!v) throw new Error(`無此星宿：${name}`)
  return v
}
