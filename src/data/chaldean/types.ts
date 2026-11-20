/** 迦勒底數字學原典資料型別。 */

export interface NumberEntry {
  number: number
  /** OCR 原文（僅做 meta.processing 所述的機械處理） */
  text: string
  /** 書中只寫「與某數同義」時，所指的數字 */
  sameAs?: number
}

export interface NumberDataset {
  meta: {
    title: string
    source: string
    version: string
    license: string
    processing: string
  }
  /** 單數 1–9 */
  numbers: NumberEntry[]
  /** 複合數 10–52 */
  compound: NumberEntry[]
}
