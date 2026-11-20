/**
 * 八字斷語原典：《滴天髓·天干論》、《子平真詮》八格。
 * 出處、版本、授權記在各 JSON 的 meta 欄位（JSON 不能寫註解）。
 */
import ditiansuiJson from './ditiansui.json'
import zipingJson from './zipingzhenquan.json'
import type { DitiansuiDataset, DitiansuiEntry, Gan, Geju, ZipingDataset, ZipingEntry } from './types'

export type {
  DataMeta,
  DitiansuiDataset,
  DitiansuiEntry,
  Element,
  Gan,
  Geju,
  ZipingDataset,
  ZipingEntry,
} from './types'

const dts = ditiansuiJson as unknown as DitiansuiDataset
const zp = zipingJson as unknown as ZipingDataset

export const DITIANSUI_META = dts.meta
export const ZIPING_META = zp.meta

/** 依甲乙丙丁戊己庚辛壬癸排列。 */
export const DITIANSUI: readonly DitiansuiEntry[] = dts.entries

/** 依原書篇序排列：正官、財、印綬、食神、偏官、傷官、陽刃、建祿月劫。 */
export const ZIPING: readonly ZipingEntry[] = zp.entries

const byGan = new Map(DITIANSUI.map((e) => [e.gan, e]))
const byGeju = new Map(ZIPING.map((e) => [e.geju, e]))

export function ditiansuiByGan(gan: Gan): DitiansuiEntry {
  const e = byGan.get(gan)
  if (!e) throw new Error(`滴天髓找不到天干：${gan}`)
  return e
}

export function zipingByGeju(geju: Geju): ZipingEntry {
  const e = byGeju.get(geju)
  if (!e) throw new Error(`子平真詮找不到格局：${geju}`)
  return e
}
