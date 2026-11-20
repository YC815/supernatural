/**
 * 《周易》64 卦卦辭、爻辭。
 * 出處、版本、授權記在 hexagrams.json 的 meta 欄位（JSON 不能寫註解）。
 */
import dataset from './hexagrams.json'
import type { Hexagram, HexagramDataset, TrigramName, YinYang } from './types'

export type { Hexagram, HexagramDataset, HexagramYao, TrigramName, YinYang } from './types'

const data = dataset as unknown as HexagramDataset

export const HEXAGRAM_META = data.meta

/** 依文王卦序排列，HEXAGRAMS[0] 是乾。 */
export const HEXAGRAMS: readonly Hexagram[] = data.hexagrams

/** 八卦三爻，index 0 = 下爻。 */
export const TRIGRAMS: Record<TrigramName, readonly [YinYang, YinYang, YinYang]> = {
  乾: [1, 1, 1],
  兌: [1, 1, 0],
  離: [1, 0, 1],
  震: [1, 0, 0],
  巽: [0, 1, 1],
  坎: [0, 1, 0],
  艮: [0, 0, 1],
  坤: [0, 0, 0],
}

const byNumber = new Map(HEXAGRAMS.map((h) => [h.number, h]))
const byName = new Map(HEXAGRAMS.map((h) => [h.name, h]))
const byLines = new Map(HEXAGRAMS.map((h) => [h.lines.join(''), h]))

function found(h: Hexagram | undefined, key: string): Hexagram {
  if (!h) throw new Error(`找不到卦：${key}`)
  return h
}

export function hexagramByNumber(number: number): Hexagram {
  return found(byNumber.get(number), String(number))
}

export function hexagramByName(name: string): Hexagram {
  return found(byName.get(name), name)
}

/** lines：六爻陰陽，index 0 = 初爻。 */
export function hexagramByLines(lines: readonly YinYang[]): Hexagram {
  const key = lines.join('')
  return found(byLines.get(key), key)
}
