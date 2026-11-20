/**
 * Petit Lenormand 36 張牌。
 * 牌序與牌名：1799 年 Johann Kaspar Hechtel《Das Spiel der Hoffnung》以來的 36 張傳統順序（事實性資料）。
 * 牌義：傳統關鍵詞，措辭由 LLM 依 1846「Philippe Lenormand」說明書傳統整理為英文短句，**不是**該說明書原文。
 *   （查證結果：1799 原說明書只有遊戲規則、無占卜牌義；1846 說明書的公有領域全文與公有領域英譯在網路上找不到可驗證的版本，
 *    現有英譯皆在版權內，故不照抄。唯 Bear、Anchor 兩張的句意取自文獻中引用的 1846 原句大意。）
 *   參考：https://marykgreer.com/2013/07/21/the-petit-lenormand-tradition/ 、
 *         https://lenormanddictionary.blogspot.com/2013/08
 * 版本：1.0（textKind: 'traditional-keywords'）。待有可驗證的 1846 公有領域全文時，替換 statement 並改 textKind。
 * 授權：牌序、牌名為事實；statement 為本專案自行撰寫，無外部授權限制。
 */
import type { Polarity } from '@/core/types'

export interface LenormandCard {
  id: string
  number: number
  nameEn: string
  /** 傳統吉凶，null 表示依鄰牌而定 */
  polarity: Polarity | null
  /** 傳統牌義英文短句 */
  statement: string
}

export const LENORMAND_META = {
  title: 'Petit Lenormand（36 cards）',
  textKind: 'traditional-keywords',
  license: '牌序牌名為事實；牌義短句為本專案撰寫',
} as const

export const LENORMAND_CARDS: readonly LenormandCard[] = [
  { id: 'rider', number: 1, nameEn: 'Rider', polarity: '吉', statement: 'News arrives; a visitor or a quick message is on its way.' },
  { id: 'clover', number: 2, nameEn: 'Clover', polarity: '吉', statement: 'A small, fleeting piece of luck; a brief opportunity to seize.' },
  { id: 'ship', number: 3, nameEn: 'Ship', polarity: '平', statement: 'Travel, trade and distance; a journey or a venture far from home.' },
  { id: 'house', number: 4, nameEn: 'House', polarity: '吉', statement: 'Home, family and stability; what is settled and secure.' },
  { id: 'tree', number: 5, nameEn: 'Tree', polarity: '吉', statement: 'Health, growth and long life; slow and steady development.' },
  { id: 'clouds', number: 6, nameEn: 'Clouds', polarity: '凶', statement: 'Doubt and confusion; the matter is unclear, and it turns better only when the light side faces the person.' },
  { id: 'snake', number: 7, nameEn: 'Snake', polarity: '凶', statement: 'Deceit, jealousy and a complicated path; a rival or false friend.' },
  { id: 'coffin', number: 8, nameEn: 'Coffin', polarity: '凶', statement: 'An ending, loss or illness; something comes to a close.' },
  { id: 'bouquet', number: 9, nameEn: 'Bouquet', polarity: '吉', statement: 'Gifts, charm and pleasant company; a kind invitation or compliment.' },
  { id: 'scythe', number: 10, nameEn: 'Scythe', polarity: '凶', statement: 'A sudden cut; danger or a decision that severs quickly.' },
  { id: 'whip', number: 11, nameEn: 'Whip', polarity: '凶', statement: 'Quarrels, repeated conflict and sharp words; also discipline and vigorous effort.' },
  { id: 'birds', number: 12, nameEn: 'Birds', polarity: '平', statement: 'Chatter and nervous talk; anxiety that comes with conversations, often between two people.' },
  { id: 'child', number: 13, nameEn: 'Child', polarity: '吉', statement: 'A new beginning; something small, innocent or just starting.' },
  { id: 'fox', number: 14, nameEn: 'Fox', polarity: '凶', statement: 'Cunning and caution; be wary of trickery and look after your own interests.' },
  { id: 'bear', number: 15, nameEn: 'Bear', polarity: '吉', statement: 'Strength and protection; happiness, though one should avoid quarrels with an envious person.' },
  { id: 'stars', number: 16, nameEn: 'Stars', polarity: '吉', statement: 'Hope, clarity and guidance; a promising and open way ahead.' },
  { id: 'stork', number: 17, nameEn: 'Stork', polarity: '吉', statement: 'Change for the better; a move, renewal or a welcome arrival.' },
  { id: 'dog', number: 18, nameEn: 'Dog', polarity: '吉', statement: 'A loyal friend; trust and faithful support.' },
  { id: 'tower', number: 19, nameEn: 'Tower', polarity: '平', statement: 'Authority, solitude and distance; institutions, or standing apart.' },
  { id: 'garden', number: 20, nameEn: 'Garden', polarity: '吉', statement: 'Society and public gatherings; being seen and meeting many people.' },
  { id: 'mountain', number: 21, nameEn: 'Mountain', polarity: '凶', statement: 'An obstacle and delay; a great barrier that takes patience.' },
  { id: 'crossroads', number: 22, nameEn: 'Crossroads', polarity: '平', statement: 'A choice between paths; a decision must be made.' },
  { id: 'mice', number: 23, nameEn: 'Mice', polarity: '凶', statement: 'Gradual loss, worry and wear; something is slowly eaten away.' },
  { id: 'heart', number: 24, nameEn: 'Heart', polarity: '吉', statement: 'Love and affection; matters of feeling.' },
  { id: 'ring', number: 25, nameEn: 'Ring', polarity: '平', statement: 'A bond, contract or commitment; a promise that binds.' },
  { id: 'book', number: 26, nameEn: 'Book', polarity: '平', statement: 'A secret, knowledge or study; something not yet revealed.' },
  { id: 'letter', number: 27, nameEn: 'Letter', polarity: '平', statement: 'A written message or document; news set down on paper.' },
  { id: 'man', number: 28, nameEn: 'Man', polarity: null, statement: 'The man in question, or the male querent; his conduct decides the matter.' },
  { id: 'woman', number: 29, nameEn: 'Woman', polarity: null, statement: 'The woman in question, or the female querent; her conduct decides the matter.' },
  { id: 'lily', number: 30, nameEn: 'Lily', polarity: '吉', statement: 'Peace, honour and maturity; calm and propriety.' },
  { id: 'sun', number: 31, nameEn: 'Sun', polarity: '吉', statement: 'Success, warmth and vitality; a great and clear happiness.' },
  { id: 'moon', number: 32, nameEn: 'Moon', polarity: '吉', statement: 'Recognition and honour; emotion, inspiration and reputation.' },
  { id: 'key', number: 33, nameEn: 'Key', polarity: '吉', statement: 'A solution and an open door; what was locked can now be reached.' },
  { id: 'fish', number: 34, nameEn: 'Fish', polarity: '吉', statement: 'Money, trade and abundance; flowing resources.' },
  { id: 'anchor', number: 35, nameEn: 'Anchor', polarity: '吉', statement: 'A happy enterprise, advantage in trade and faithful love; but when far from the person, deception in ideas.' },
  { id: 'cross', number: 36, nameEn: 'Cross', polarity: '凶', statement: 'A burden, suffering or fate to be borne; always an ominous sign.' },
]

const byId = new Map(LENORMAND_CARDS.map((c) => [c.id, c]))

export function lenormandCardById(id: string): LenormandCard {
  const c = byId.get(id)
  if (!c) throw new Error(`未知的雷諾曼牌 id：${id}`)
  return c
}
