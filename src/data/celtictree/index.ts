/**
 * 凱爾特樹曆（Robert Graves 十三月樹曆）：月份日期區間與樹的意涵。
 * 出處：日期區間取自 Robert Graves《The White Goddess》(1948) 所提出的十三個月樹曆，
 *   此表為通行的公曆固定日期版本（每月 28 天，12/23 為無樹日）。
 *   樹曆本身是 Graves 的現代構作，不是歷史上證實的古凱爾特曆法；歐甘字母（Ogham）名稱與樹木對應為愛爾蘭中古文獻所載。
 * 版本：2026-11-20 整理。
 * 授權：日期區間與歐甘字母名稱為事實資料，沒有收錄任何 Graves 的文字。
 *   `meaning` 為 llm 依凱爾特／不列顛民間常見的樹木象徵白話寫成，不是 Graves 原文，也不是任何古典原典斷語，未經人工校訂。
 */

/** 日期以 'MMDD' 表示，含頭含尾。 */
export type DateRange = readonly [start: string, end: string]

export interface TreeMonth {
  /** Fact.id 用，小寫 ASCII */
  id: string
  /** 英文樹名；無樹日為 null */
  tree: string | null
  zh: string
  /** 歐甘字母名；無樹日為 null */
  ogham: string | null
  /** 公曆日期區間；樺樹跨年，有兩段 */
  ranges: readonly DateRange[]
  /** 現代通行的樹木象徵（白話） */
  meaning: string
  translator: 'llm'
}

export const TREE_MONTHS: readonly TreeMonth[] = [
  { id: 'birch', tree: 'Birch', zh: '樺樹', ogham: 'Beith', ranges: [['1224', '1231'], ['0101', '0120']], meaning: '象徵新生與重新開始。樺樹是荒地上最先長出的樹，性格偏積極、愛開創，也像愛清理舊物的人。', translator: 'llm' },
  { id: 'rowan', tree: 'Rowan', zh: '花楸', ogham: 'Luis', ranges: [['0121', '0217']], meaning: '民間相信花楸能辟邪護身，象徵保護與直覺。性格敏銳、有洞察力，重視自己的界線。', translator: 'llm' },
  { id: 'ash', tree: 'Ash', zh: '梣樹', ogham: 'Nion', ranges: [['0218', '0317']], meaning: '高大的梣樹在北歐與不列顛神話中常連結世界之樹，象徵連結與視野。性格愛想像、重視理想與內在世界。', translator: 'llm' },
  { id: 'alder', tree: 'Alder', zh: '赤楊', ogham: 'Fearn', ranges: [['0318', '0414']], meaning: '赤楊長在水邊、木材泡水不腐，象徵堅韌與勇於面對。性格有勇氣、肯承擔，願意為人擋風。', translator: 'llm' },
  { id: 'willow', tree: 'Willow', zh: '柳樹', ogham: 'Saille', ranges: [['0415', '0512']], meaning: '柳樹近水、枝條柔韌，常和月亮、情感與直覺連結。性格柔軟有彈性、感受力強，也容易受情緒牽動。', translator: 'llm' },
  { id: 'hawthorn', tree: 'Hawthorn', zh: '山楂', ogham: 'Huath', ranges: [['0513', '0609']], meaning: '山楂在五月開花，民間視為與仙靈與春日節慶有關的樹，象徵熱情與界線。性格熱烈、重情，也帶點矛盾與克制。', translator: 'llm' },
  { id: 'oak', tree: 'Oak', zh: '橡樹', ogham: 'Duir', ranges: [['0610', '0707']], meaning: '橡樹在凱爾特文化中與力量、門與長壽連結，是祭儀裡最受敬重的樹。性格穩重、可靠，愛護家人也不輕易低頭。', translator: 'llm' },
  { id: 'holly', tree: 'Holly', zh: '冬青', ogham: 'Tinne', ranges: [['0708', '0804']], meaning: '冬青常綠且帶刺，象徵堅持與保護。性格正直、有鬥志，講義氣，也要記得收起一點銳角。', translator: 'llm' },
  { id: 'hazel', tree: 'Hazel', zh: '榛樹', ogham: 'Coll', ranges: [['0805', '0901']], meaning: '愛爾蘭傳說中榛果與智慧連結，象徵學習與知識。性格好奇、愛鑽研、重視理解勝過表面熱鬧。', translator: 'llm' },
  { id: 'vine', tree: 'Vine', zh: '葡萄藤', ogham: 'Muin', ranges: [['0902', '0929']], meaning: '葡萄藤象徵豐收與情感的兩面：能帶來歡樂，也可能失控。性格感性、懂享受，需要留意節制。', translator: 'llm' },
  { id: 'ivy', tree: 'Ivy', zh: '常春藤', ogham: 'Gort', ranges: [['0930', '1027']], meaning: '常春藤攀附而上、四季常青，象徵堅持與依附。性格忠誠、念舊，重視緊密的關係，也不易放手。', translator: 'llm' },
  { id: 'reed', tree: 'Reed', zh: '蘆葦', ogham: 'Ngetal', ranges: [['1028', '1124']], meaning: '蘆葦長在水邊、風來即彎卻不折，象徵適應力與言語。性格善於觀察、擅長言辭與調解。', translator: 'llm' },
  { id: 'elder', tree: 'Elder', zh: '接骨木', ogham: 'Ruis', ranges: [['1125', '1222']], meaning: '接骨木在民間傳說裡兼具庇護與禁忌，象徵結束與轉化。性格看得開、有深度，常是陪人度過轉換期的角色。', translator: 'llm' },
  { id: 'yule', tree: null, zh: '無樹日（12 月 23 日）', ogham: null, ranges: [['1223', '1223']], meaning: '十三個各 28 天的樹月共 364 天，剩下的一天不屬於任何一棵樹，置於冬至前後，象徵年與年之間的空檔與重生。', translator: 'llm' },
]

export const TREE_SOURCE =
  '凱爾特樹曆（Graves 十三月樹曆，日期區間為事實資料）；樹的意涵為民間常見象徵，llm 白話整理，非 Graves 原文，亦非古典原典斷語'

/** 每個樹月的天數（無樹日為 1，其餘 28）。 */
export function rangeLength(m: TreeMonth): number {
  return m.ranges.reduce((s, [a, b]) => s + dayIndex(b) - dayIndex(a) + 1, 0)
}

/** 'MMDD' → 以閏年為準的年內序號（1–366），僅供區間長度與排序。 */
export function dayIndex(mmdd: string): number {
  const cum = [0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335]
  return cum[Number(mmdd.slice(0, 2)) - 1] + Number(mmdd.slice(2))
}

/** 查某月日落在哪個樹月；每個日期恰好屬於一個。2/29 歸梣樹。 */
export function treeMonthOf(mmdd: string): TreeMonth {
  const m = TREE_MONTHS.find((t) => t.ranges.some(([a, b]) => mmdd >= a && mmdd <= b))
  if (!m) throw new Error(`日期 ${mmdd} 不在任何樹月內`)
  return m
}
