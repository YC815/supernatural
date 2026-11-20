/** 《梅花易數》體用斷語資料的型別。 */
import type { Polarity } from '@/core/types'

export type TiyongRelation = '比和' | '用生體' | '體生用' | '用剋體' | '體剋用'

export interface TiyongEntry {
  /** 原文子句，逐字取自來源，不含結尾標點 */
  text: string
  /** 依原文字面判定的吉凶 */
  polarity: Polarity
}

export interface TiyongDataset {
  meta: {
    title: string
    /** 取得來源（URL） */
    source: string
    /** 取得日期與來源 revision id */
    version: string
    license: string
    /** 對來源做過的機械處理，不得包含改字 */
    processing: string
  }
  relations: Record<TiyongRelation, TiyongEntry>
}
