/** 八字原典資料的型別。 */

export type Gan = '甲' | '乙' | '丙' | '丁' | '戊' | '己' | '庚' | '辛' | '壬' | '癸'

export type Element = '木' | '火' | '土' | '金' | '水'

/** 子平真詮八格（陽刃與建祿月劫各自成篇，故共八項）。 */
export type Geju = '正官格' | '財格' | '印格' | '食神格' | '偏官格' | '傷官格' | '陽刃格' | '建祿月劫'

export interface DataMeta {
  /** 文本名稱與底本 */
  title: string
  /** 取得來源（URL） */
  source: string
  /** 取得日期或來源版本 */
  version: string
  license: string
  /** 對來源做過的機械處理，不得包含改字 */
  processing: string
  /** 來源本身已知的錄入錯誤；原文不改，只記錄 */
  knownIssues?: string[]
}

export interface DitiansuiEntry {
  gan: Gan
  element: Element
  /** 例：'甲木' */
  title: string
  /** 〈天干論〉該干的正文，不含注 */
  text: string
}

export interface DitiansuiDataset {
  meta: DataMeta
  entries: DitiansuiEntry[]
}

export interface ZipingEntry {
  geju: Geju
  /** 篇名，例：'論正官' */
  chapter: string
  /** 原書篇序（第 N 篇） */
  chapterNo: number
  /** 該篇原文第一段 */
  text: string
}

export interface ZipingDataset {
  meta: DataMeta
  entries: ZipingEntry[]
}
