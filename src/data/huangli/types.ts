export interface HuangliMeta {
  title: string
  source: string
  version: string
  license: string
  processing: string
}

export interface XiuInfo {
  /** 七曜：日月火水木金土 */
  zheng: string
  /** 星宿動物 */
  animal: string
  /** 吉凶 */
  luck: string
  /** 星宿歌原文 */
  song: string
}

export interface TermsDataset {
  meta: HuangliMeta
  /** 簡體宜忌用語 → 繁體 */
  terms: Record<string, string>
  /** 簡體建除神 → 繁體 */
  zhixing: Record<string, string>
}

export interface XiuDataset {
  meta: HuangliMeta
  xiu: Record<string, XiuInfo>
}
