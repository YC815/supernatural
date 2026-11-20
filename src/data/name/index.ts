/**
 * 姓名學資料。出處、版本（commit）、授權記在各 JSON 的 meta 欄位（JSON 不能寫註解）。
 *  - kangxi.json：康熙筆畫，breezyreeds/kangxi-strokecount，MIT
 *  - shuli81.json、sancai125.json：shunshi-ai/naming-mcp，MIT；解說為該專案作者自寫，不是熊崎原典
 * 複姓清單為常見（含台灣）複姓，手列。
 */
import kangxi from './kangxi.json'
import sancai from './sancai125.json'
import shuli from './shuli81.json'

export interface ShuliEntry {
  level: string
  poem: string
  text: string
  keywords: string
  levelNote?: string
}

export interface SancaiEntry {
  level: string
  text: string
}

export const KANGXI_META = kangxi.meta
export const SHULI_META = shuli.meta
export const SANCAI_META = sancai.meta

/** 解說文字的出處標示：不得標成熊崎原典。 */
export const NAMING_SOURCE = 'naming-mcp 整理'

const STROKES = new Map<string, number>()
for (const [n, chars] of Object.entries(kangxi.strokes as Record<string, string>)) {
  for (const ch of chars) STROKES.set(ch, Number(n))
}

/** 康熙筆畫；查不到回傳 undefined。 */
export function kangxiStrokes(ch: string): number | undefined {
  return STROKES.get(ch)
}

/** 數理 1–81；超過 81 減 80 再查。 */
export function shuliEntry(n: number): ShuliEntry {
  const k = n > 81 ? n - 80 : n
  const e = (shuli.entries as Record<string, ShuliEntry>)[String(k)]
  if (!e) throw new Error(`找不到數理：${n}`)
  return e
}

export function sancaiEntry(combo: string): SancaiEntry {
  const e = (sancai.entries as Record<string, SancaiEntry>)[combo]
  if (!e) throw new Error(`找不到三才配置：${combo}`)
  return e
}

export const COMPOUND_SURNAMES: readonly string[] = [
  '歐陽', '司馬', '諸葛', '上官', '東方', '皇甫', '尉遲', '公孫', '慕容', '夏侯',
  '令狐', '長孫', '宇文', '司徒', '端木', '軒轅', '澹臺', '澹台', '獨孤', '南宮',
  '西門', '呼延', '張簡', '范姜', '申屠', '公冶', '太史', '鍾離', '閭丘', '子車',
  '拓跋', '賀蘭', '百里', '第五', '東郭', '南郭', '左丘', '單于', '濮陽', '淳于',
]
