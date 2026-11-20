/** 64 卦原典資料的型別。易經與梅花易數共用。 */

/** 0 = 陰爻，1 = 陽爻 */
export type YinYang = 0 | 1

export type TrigramName = '乾' | '兌' | '離' | '震' | '巽' | '坎' | '艮' | '坤'

export interface HexagramYao {
  /** 爻位，1 = 初爻，6 = 上爻 */
  position: 1 | 2 | 3 | 4 | 5 | 6
  /** 爻題，例：'初九'、'六二'、'上六' */
  label: string
  /** 爻辭原文，不含爻題 */
  text: string
}

export interface Hexagram {
  /** 文王卦序，1–64 */
  number: number
  /** 卦名，例：'乾'、'同人'、'既濟' */
  name: string
  /** Unicode 卦符（U+4DC0 起） */
  symbol: string
  /** 六爻陰陽，index 0 = 初爻，index 5 = 上爻 */
  lines: [YinYang, YinYang, YinYang, YinYang, YinYang, YinYang]
  /** 下卦（內卦），對應 lines[0..2] */
  lower: TrigramName
  /** 上卦（外卦），對應 lines[3..5] */
  upper: TrigramName
  /** 卦辭原文，不含「卦名：」前綴 */
  judgment: string
  /** 六條爻辭，依爻位由初到上 */
  yao: [HexagramYao, HexagramYao, HexagramYao, HexagramYao, HexagramYao, HexagramYao]
  /** 只有乾（用九）與坤（用六）有 */
  yong?: { label: '用九' | '用六'; text: string }
}

export interface HexagramDataset {
  meta: {
    /** 文本名稱與底本 */
    title: string
    /** 取得來源（URL） */
    source: string
    /** 取得日期或來源版本（revision id） */
    version: string
    license: string
    /** 對來源做過的機械處理（去前綴、去爻題等），不得包含改字 */
    processing: string
  }
  hexagrams: Hexagram[]
}
