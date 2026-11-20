/**
 * Petit Lenormand 牌義的中文白話。translator: 'llm'；未經人工校訂。
 */
export const LENORMAND_TRANSLATION_META = { translator: 'llm' } as const

const entries: Readonly<Record<string, string>> = {
  rider: '消息將至；訪客或快速的訊息正在路上。',
  clover: '小而短暫的幸運；一個要抓緊的短暫機會。',
  ship: '旅行、貿易與遠方；一趟遠離家的行程或事業。',
  house: '家、家人與穩定；已安頓、有保障的事。',
  tree: '健康、成長與長壽；緩慢而穩健的發展。',
  clouds: '疑慮與混亂；事情不明朗，只有亮的一面朝向本人時才轉好。',
  snake: '欺騙、嫉妒與曲折的路；對手或假朋友。',
  coffin: '結束、損失或疾病；某件事走向終點。',
  bouquet: '禮物、魅力與愉快的相伴；善意的邀請或讚美。',
  scythe: '突然的切斷；危險或快速斬斷的決定。',
  whip: '爭吵、反覆的衝突與尖銳的話；也指紀律與賣力的努力。',
  birds: '閒談與緊張的交談；伴隨對話而來的焦慮，常在兩人之間。',
  child: '新的開始；微小、純真或剛起步的事。',
  fox: '狡詐與謹慎；提防詭計，照顧好自己的利益。',
  bear: '力量與庇護；幸福，但要避免與嫉妒的人爭論。',
  stars: '希望、清明與指引；前路有望而開闊。',
  stork: '往好的方向改變；搬遷、更新或受歡迎的到來。',
  dog: '忠實的朋友；信任與忠誠的支持。',
  tower: '權威、孤獨與距離；機構，或與人保持距離。',
  garden: '社交與公開聚會；被人看見、結識許多人。',
  mountain: '阻礙與延遲；需要耐心的大關卡。',
  crossroads: '岔路上的選擇；必須做出決定。',
  mice: '逐漸的損耗、擔憂與消磨；有東西被慢慢蛀蝕。',
  heart: '愛與情感；與感情有關的事。',
  ring: '連結、契約或承諾；有約束力的諾言。',
  book: '祕密、知識或研讀；尚未揭曉的事。',
  letter: '書面訊息或文件；寫在紙上的消息。',
  man: '所問的那位男性，或男性問卜者；他的作為決定此事。',
  woman: '所問的那位女性，或女性問卜者；她的作為決定此事。',
  lily: '平靜、榮譽與成熟；安穩與得體。',
  sun: '成功、溫暖與活力；極大而清朗的幸福。',
  moon: '認可與榮譽；情感、靈感與名聲。',
  key: '解答與開啟的門；原本鎖住的現在可以觸及。',
  fish: '金錢、買賣與豐足；流動的資源。',
  anchor: '順利的事業、買賣上的好處與忠誠的愛；但若離本人遠，則是想法上的欺騙。',
  cross: '重擔、苦難或須承受的命運；永遠是不祥之兆。',
}

export function translateFact(id: string): string | undefined {
  const m = /^lenormand\.pos\.[^.]+\.card\.([^.]+)$/.exec(id)
  return m && Object.hasOwn(entries, m[1]) ? entries[m[1]] : undefined
}
export const LENORMAND_TRANSLATION_KEYS = Object.keys(entries)
