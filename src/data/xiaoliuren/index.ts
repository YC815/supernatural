/**
 * 小六壬六宮口訣。
 * 出處：《增補許真君萬全玉匣記》「李淳風六壬時課」一系的通行口訣（元《事林廣記》已載六曜名稱）。
 * 版本：通行本，各刊本字句略有出入；本檔為專案擁有者指定的通行文字，未逐字對照特定刊本。
 * 授權：傳統口訣，作者逝世逾百年，公有領域。
 * 吉凶：依「大安、速喜、小吉為吉，其餘為凶」之通說；留連主遲滯，標平。
 * 白話譯文見 translations.ts（translator: 'llm'）。
 */
import type { Polarity } from '@/core/types'

export const PALACE_NAMES = ['大安', '留連', '速喜', '赤口', '小吉', '空亡'] as const
export type PalaceName = (typeof PALACE_NAMES)[number]

export interface XiaoliurenPalace {
  /** 起課順序 0–5，從大安起 */
  index: number
  name: PalaceName
  /** 口訣原文 */
  verse: string
  polarity: Polarity
}

export const XIAOLIUREN_META = {
  title: '小六壬口訣',
  source: '增補許真君萬全玉匣記·李淳風六壬時課（通行口訣）',
  version: '通行本',
  license: '公有領域',
} as const

export const XIAOLIUREN_PALACES: readonly XiaoliurenPalace[] = [
  { index: 0, name: '大安', polarity: '吉', verse: '大安事事昌，求財在坤方，失物去不遠，宅舍保安康，行人身未動，病者主無妨，將軍回田野，仔細更推詳。' },
  { index: 1, name: '留連', polarity: '平', verse: '留連事難成，求謀日未明，官事只宜緩，去者未回程，失物南方見，急討方遂心，更須防口舌，人口且太平。' },
  { index: 2, name: '速喜', polarity: '吉', verse: '速喜喜來臨，求財向南行，失物申未午，逢人路上尋，官事有福德，病者無禍侵，田宅六畜吉，行人音信真。' },
  { index: 3, name: '赤口', polarity: '凶', verse: '赤口主口舌，官非切宜防，失物速速討，行人有驚慌，六畜多作怪，病者出西方，更須防咒詛，誠恐染瘟疫。' },
  { index: 4, name: '小吉', polarity: '吉', verse: '小吉最吉昌，路上好商量，陰人來報喜，失物在坤方，行人立便至，交關甚是強，凡事皆和合，病者叩穹蒼。' },
  { index: 5, name: '空亡', polarity: '凶', verse: '空亡事不祥，陰人無主張，求財無利益，行人有災殃，失物都難尋，官事有刑傷，病人逢暗鬼，解禳保平安。' },
]

/** 依宮名取宮。 */
export function palaceByName(name: string): XiaoliurenPalace | undefined {
  return XIAOLIUREN_PALACES.find((p) => p.name === name)
}

/** 依序號（0–5，不限範圍，自動取模）取宮。 */
export function palaceAt(index: number): XiaoliurenPalace {
  return XIAOLIUREN_PALACES[((index % 6) + 6) % 6]
}
