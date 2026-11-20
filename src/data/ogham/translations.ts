/**
 * Bríatharogam Morainn mic Moín（Calder 1917 英譯）的白話譯文。
 * translator: 'llm'；未經人工校訂，非原典。
 */
export const OGHAM_TRANSLATION_META = { translator: 'llm' } as const

const entries: Readonly<Record<string, string>> = {
  beithe: '枯萎的樹幹與秀美的長髮（樺）。',
  luis: '眼中的喜悅（花楸）。',
  fern: '戰士隊伍的盾牌（赤楊）。',
  sail: '無生命者的臉色（柳）。',
  nin: '對和平的制約（梣）。',
  uath: '一群狼（荊棘）。',
  dair: '灌木叢中最高者（橡）。',
  tinne: 'trian（Calder 未給英譯，此處不強行翻譯）。',
  coll: '樹中最美者（榛）。',
  cert: '母鹿的庇護處（蘋果樹）。',
  muin: '用力時最強者（葡萄藤）。',
  gort: '比一切草都甜（常春藤）。',
  getal: '醫者之力（金雀花）。',
  straif: '紅色中最濃者（黑刺李）。',
  ruis: '最深的臉紅（接骨木）。',
  ailm: '最響亮的呻吟（冷杉）。',
  onn: '馬匹的助手（荊豆）。',
  ur: '在寒冷的居所裡（石楠）。',
  edad: '分辨出的樹（白楊）。',
  idad: '最古老的樹（紫杉）。',
}

export function translateFact(id: string): string | undefined {
  const m = /^ogham\.pos\.[^.]+\.fid\.([^.]+)$/.exec(id)
  return m && Object.hasOwn(entries, m[1]) ? entries[m[1]] : undefined
}
export const OGHAM_TRANSLATION_KEYS = Object.keys(entries)
