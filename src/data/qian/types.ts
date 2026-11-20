/** 觀音一百籤資料型別。資料出處、授權見 lots.json 的 meta。 */

export interface QianMeta {
  title: string
  source: string
  version: string
  license: string
  processing: string
}

export interface QianLot {
  /** 籤號 1–100 */
  number: number
  /** 籤詩原文，四句（來源「詩曰一」） */
  poem: string[]
  /** 來源「詩曰二」的異文，四句；來源有才有 */
  poemAlt?: string[]
  /** 等級，照來源原字，例：'上籤'、'下籤（中籤）' */
  grade?: string
  /** 典故題名 */
  story?: string
  /** 解曰原文 */
  explanation?: string
}

export interface QianData {
  meta: QianMeta
  lots: QianLot[]
}
