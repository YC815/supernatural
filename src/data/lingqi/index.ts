/**
 * 《靈棋經》125 卦資料。
 * 出處、版本、授權見 hexagrams.json 的 meta。
 */
import data from './hexagrams.json'
import type { LingqiData, LingqiHexagram, LingqiMeta } from './types'

const typed = data as LingqiData

export const LINGQI_META: LingqiMeta = typed.meta
export const LINGQI_HEXAGRAMS: readonly LingqiHexagram[] = typed.hexagrams

const BY_NUMBER = new Map(LINGQI_HEXAGRAMS.map((h) => [h.number, h]))
const BY_COUNTS = new Map(LINGQI_HEXAGRAMS.map((h) => [`${h.up}${h.mid}${h.down}`, h]))

/** 依卦序取卦；不在 1–125 回 undefined。 */
export function hexagramByNumber(n: number): LingqiHexagram | undefined {
  return BY_NUMBER.get(n)
}

/** 依三組朝字面的棋子數（各 0–4）取卦。 */
export function hexagramByCounts(up: number, mid: number, down: number): LingqiHexagram | undefined {
  return BY_COUNTS.get(`${up}${mid}${down}`)
}

export type { LingqiData, LingqiHexagram, LingqiMeta }
