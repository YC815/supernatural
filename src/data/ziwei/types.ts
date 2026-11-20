/** 紫微斗數星曜斷語資料的型別。 */

export type MajorStarName =
  | '紫微'
  | '天機'
  | '太陽'
  | '武曲'
  | '天同'
  | '廉貞'
  | '天府'
  | '太陰'
  | '貪狼'
  | '巨門'
  | '天相'
  | '天梁'
  | '七殺'
  | '破軍'

export interface ZiweiStarText {
  name: MajorStarName
  /** 《紫微斗數全書·諸星問答論》該星「答曰」段原文，一字不改 */
  text: string
}

export interface ZiweiStarDataset {
  meta: {
    title: string
    /** 取得來源（URL 與 revision） */
    source: string
    version: string
    license: string
    /** 對來源做過的機械處理，不得包含改字 */
    processing: string
  }
  stars: ZiweiStarText[]
}
