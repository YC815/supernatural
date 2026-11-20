/**
 * 小六壬六宮口訣的白話譯文。
 * 由 LLM 產生、存檔，執行時不即時翻譯；未經人工校訂，非原典。
 * translator: 'llm'；key 與 engine 的 Fact id 一致：xiaoliuren.palace.<宮名>。
 */
export const XIAOLIUREN_TRANSLATION_META = {
  translator: 'llm',
  model: 'claude-sonnet-5-5',
  date: '2026-11-20',
  source: 'src/data/xiaoliuren/index.ts（小六壬六宮口訣）',
  license: '譯文由 LLM 產生，未經人工校訂，非原典；口訣原文為公有領域。',
} as const

const entries: Readonly<Record<string, string>> = {
  'xiaoliuren.palace.大安': '大安主事事順昌。求財往西南方向；遺失的東西沒走遠；家宅平安；出門的人還沒動身；生病的人沒大礙；將軍回到田野，表示事情已趨平靜，仍要仔細推敲。',
  'xiaoliuren.palace.留連': '留連主事情拖延、難成。謀事前景還不明朗；官司宜慢不宜急；出門的人還沒回來；遺失的東西在南方可找到，要趕緊討回才如意；要防口舌，家人大致平安。',
  'xiaoliuren.palace.速喜': '速喜主喜事將至。求財往南方走；遺失的東西在申、未、午（西南到南）的方位；人可在路上遇到；官司有福氣；病人無災禍；田宅、牲畜皆吉；出門的人消息屬實。',
  'xiaoliuren.palace.赤口': '赤口主口舌是非。要嚴防官非；遺失的東西要趕快討回；出門的人有驚險；牲畜易出怪事；病人要往西方求醫；還要防人詛咒，恐怕染上瘟疫。',
  'xiaoliuren.palace.小吉': '小吉最為吉利。在路上好商量事情；有女性帶來喜訊；遺失的東西在西南方；出門的人很快就到；買賣往來興旺；凡事和合；病人向天祈禱可望好轉。',
  'xiaoliuren.palace.空亡': '空亡主事不吉。女性不拿主意；求財沒有利益；出門的人有災禍；遺失的東西難尋；官司有刑傷；病人遇到暗鬼作祟，要禳解才能保平安。',
}

/** id 例：`xiaoliuren.palace.大安`。 */
export function translateFact(id: string): string | undefined {
  return Object.hasOwn(entries, id) ? entries[id] : undefined
}
