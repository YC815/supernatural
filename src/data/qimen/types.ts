/** 奇門遁甲斷語資料的型別。 */
import type { Polarity } from '@/core/types'

export interface QimenTextEntry {
  /** 原文，逐字取自來源，不含結尾句號 */
  text: string
  /** 出處，例：'奇門遁甲統宗·卷二·开门所主' */
  source: string
  /** 依原文字面判定；類神、所主等無明確吉凶者為 null */
  polarity: Polarity | null
}

export interface QimenTextSource {
  title: string
  url: string
  /** 取得日期與來源 revision id */
  version: string
  license: string
}

export interface QimenTextDataset {
  meta: {
    title: string
    sources: QimenTextSource[]
    /** 對來源做過的機械處理，不得包含改字 */
    processing: string[]
  }
  /** key：`<分類>.<鍵>`，分類為 star / starclass / door / god / pattern */
  entries: Record<string, QimenTextEntry>
}
