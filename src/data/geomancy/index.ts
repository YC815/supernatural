/**
 * 土占資料：十六象與十二宮斷語。出處、版本、授權見 figures.json 的 meta。
 * 原文為 Agrippa（偽）《Fourth Book of Occult Philosophy》Turner 英譯（1655），公有領域；
 * 斷語一字不改（含原文拼寫）。譯名、吉凶、元素歸納為本專案所加，meta 內有說明。
 */
import data from './figures.json'
import type { GeomancyData, GeomancyFigure } from './types'

const typed = data as GeomancyData

export const GEOMANCY_META = typed.meta
export const GEOMANCY_SOURCE = 'Agrippa《Fourth Book of Occult Philosophy》（Turner 英譯 1655）·Of Geomancy'
export const FIGURES: readonly GeomancyFigure[] = typed.figures
export const HOUSE_MEANINGS: readonly string[] = typed.houseMeanings
/** Cauda Draconis 原文只有這一句：各宮斷語與 Caput 相反。 */
export const CAUDA_STATEMENT: string = typed.cauda

const BY_ID = new Map(FIGURES.map((f) => [f.id, f]))
const BY_ROWS = new Map(FIGURES.map((f) => [f.rows.join(''), f]))

export function figureById(id: string): GeomancyFigure | undefined {
  return BY_ID.get(id)
}

/** 由四行點數（由上而下，各為 1 或 2）取象。 */
export function figureByRows(rows: readonly number[]): GeomancyFigure | undefined {
  return BY_ROWS.get(rows.join(''))
}

export type { GeomancyData, GeomancyFigure }
