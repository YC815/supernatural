/**
 * 數字 1–9（及來源另有的 11、22）含義：L. Dow Balliett《How to Attain Success Through the Strength of Vibration》(1905)。
 * 出處、版本、授權記在 numbers.json 的 meta 欄位（JSON 不能寫註解）。
 */
import dataset from './numbers.json'
import type { NumberDataset, NumberText } from './types'

export type { NumberDataset, NumberText } from './types'

const data = dataset as unknown as NumberDataset

export const NUMBER_META = data.meta

export const NUMBER_TEXTS: readonly NumberText[] = data.numbers

/** 出處標示用：作者、書名、章節。 */
export const NUMBER_SOURCE = {
  author: 'L. Dow Balliett',
  book: 'How to Attain Success Through the Strength of Vibration',
  chapter: 'Numbers in Detail',
} as const

const byNumber = new Map(NUMBER_TEXTS.map((t) => [t.number, t]))

export function hasNumberText(number: number): boolean {
  return byNumber.has(number)
}

export function numberText(number: number): NumberText {
  const t = byNumber.get(number)
  if (!t) throw new Error(`找不到數字含義：${number}`)
  return t
}
