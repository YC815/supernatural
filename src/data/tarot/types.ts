export type TarotSuit = 'wands' | 'cups' | 'swords' | 'pentacles'

export interface TarotCard {
  /** 穩定 ascii slug，例：'major-00-fool'、'cups-03'、'wands-king' */
  id: string
  arcana: 'major' | 'minor'
  /** 僅小牌 */
  suit?: TarotSuit
  /** 大牌 '0'..'21'；小牌 'ace'、'2'..'10'、'page'、'knight'、'queen'、'king' */
  rank: string
  /** 來源原名 */
  nameEn: string
  /** 通行中譯（慣用譯名，非原典） */
  nameZh: string
  /** Waite 原文，Divinatory Meanings */
  upright: string
  /** Waite 原文，Reversed；原書沒有該牌逆位條文時為 null */
  reversed: string | null
}

export interface CelticCrossPosition {
  /** 位置 slug，用於 Fact id */
  key: string
  /** 1..10，對應原文 First..Tenth Card */
  order: number
  /** 原書圖解標示 */
  labelEn: string
  /** 中譯標籤（慣用譯名，非原典） */
  labelZh: string
  /** 該位置的說明原文 */
  text: string
}

export interface TarotMeta {
  title: string
  source: string
  version: string
  license: string
  processing: string
}

export interface TarotData {
  meta: TarotMeta
  cards: TarotCard[]
  celticCross: CelticCrossPosition[]
}
