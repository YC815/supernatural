/**
 * 迦勒底數字學：字母數值表與數字含義。
 * 含義：Cheiro《Cheiro's Book of Numbers》(1926)，出處、版本、授權、處理方式記在 numbers.json 的 meta 欄位（JSON 不能寫註解）。
 * 字母表：書中的字母表是圖片，OCR 沒有；以下為通行的 Cheiro／迦勒底表（無 9），
 *   並以書中算例交叉核對：Lloyd=18→9、Baldwin=22→4、Melba=15→6、Napoleon=41→5、Dame=14→5（見 chaldean.test.ts）。
 * 授權：字母對照表是事實資料。
 */
import dataset from './numbers.json'
import type { NumberDataset, NumberEntry } from './types'

export type { NumberDataset, NumberEntry } from './types'

const data = dataset as unknown as NumberDataset

export const NUMBER_META = data.meta

export const SINGLE_TEXTS: readonly NumberEntry[] = data.numbers
export const COMPOUND_TEXTS: readonly NumberEntry[] = data.compound

export const NUMBER_SOURCE = {
  author: 'Cheiro',
  book: "Cheiro's Book of Numbers",
} as const

/** 迦勒底字母表：A–Z 對 1–8，沒有字母對應 9。 */
export const CHALDEAN_LETTERS: Readonly<Record<string, number>> = {
  A: 1, B: 2, C: 3, D: 4, E: 5, F: 8, G: 3, H: 5, I: 1,
  J: 1, K: 2, L: 3, M: 4, N: 5, O: 7, P: 8, Q: 1, R: 2,
  S: 3, T: 4, U: 6, V: 6, W: 6, X: 5, Y: 1, Z: 7,
}

/** 書中複合數的上限（5×9 加 7）。 */
export const MAX_COMPOUND = 52

const singles = new Map(SINGLE_TEXTS.map((t) => [t.number, t]))
const compounds = new Map(COMPOUND_TEXTS.map((t) => [t.number, t]))

export function singleText(n: number): NumberEntry {
  const t = singles.get(n)
  if (!t) throw new Error(`找不到單數含義：${n}`)
  return t
}

/** 解開「與某數同義」；回傳實際有原文的條目，及原本查的數字是否為轉指。 */
export function compoundText(n: number): { entry: NumberEntry; requested: number } {
  let cur = compounds.get(n)
  if (!cur) throw new Error(`找不到複合數含義：${n}`)
  const seen = new Set<number>()
  while (cur.sameAs !== undefined) {
    if (seen.has(cur.number)) throw new Error(`複合數 ${n} 的 sameAs 循環`)
    seen.add(cur.number)
    const next = compounds.get(cur.sameAs)
    if (!next) throw new Error(`複合數 ${cur.number} 指向不存在的 ${cur.sameAs}`)
    cur = next
  }
  return { entry: cur, requested: n }
}

export function hasCompoundText(n: number): boolean {
  return compounds.has(n)
}
