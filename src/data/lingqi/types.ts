/** 靈棋經資料型別。出處、授權見 hexagrams.json 的 meta。 */

export interface LingqiMeta {
  title: string
  source: string
  version: string
  license: string
  processing: string
}

export interface LingqiHexagram {
  /** 卦序 1–125，依原書排列 */
  number: number
  /** 棋子組合，例：'一上一中一下'；第 125 卦為 '純陰' */
  key: string
  /** 朝「字」面的上／中／下棋子數，各 0–4 */
  up: number
  mid: number
  down: number
  /** 卦名原字，例：'大通卦'、'歲登勢' */
  name: string
  /** 例：'升騰之象' */
  image: string
  /** 陰陽與方位屬性，例：'純陽得令 乾天西北'；第 125 卦來源無 */
  attribute: string
  /** 象曰原文 */
  xiang: string
  /** 詩曰原文 */
  shi: string
  /** 來源「又：」之後的第二首 */
  shiAlt?: string
}

export interface LingqiData {
  meta: LingqiMeta
  hexagrams: LingqiHexagram[]
}
