/** 數字含義原典資料的型別。 */

export interface NumberText {
  /** 1–9，來源另有的 11、22 也收 */
  number: number
  /** 原文逐字（僅做 meta.processing 所述的機械處理） */
  text: string
}

export interface NumberDataset {
  meta: {
    /** 文本名稱與底本 */
    title: string
    /** 取得來源（URL） */
    source: string
    /** 取得日期或來源版本 */
    version: string
    license: string
    /** 對來源做過的機械處理，不得包含改字 */
    processing: string
  }
  numbers: NumberText[]
}
