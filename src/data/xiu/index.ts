/**
 * 二十八宿吉凶歌與七曜禽星配屬。
 * 出處、版本、授權記在 xiu.json 的 meta 欄位（JSON 不能寫註解）。
 */
import dataset from './xiu.json'

export type XiuName =
  | '角' | '亢' | '氐' | '房' | '心' | '尾' | '箕'
  | '斗' | '牛' | '女' | '虛' | '危' | '室' | '壁'
  | '奎' | '婁' | '胃' | '昴' | '畢' | '觜' | '參'
  | '井' | '鬼' | '柳' | '星' | '張' | '翼' | '軫'

export interface XiuEntry {
  name: XiuName
  /** 七曜：日月火水木金土 */
  element: string
  /** 禽星，例：角木蛟的「蛟」 */
  animal: string
  luck: '吉' | '兇'
  /** 吉凶歌原文 */
  song: string
}

interface XiuDataset {
  meta: { title: string; source: string; version: string; license: string; processing: string }
  entries: XiuEntry[]
}

const data = dataset as unknown as XiuDataset

export const XIU_META = data.meta

/** 依角、亢、氐…軫排列（東方青龍起，順序與值日循環一致）。 */
export const XIU: readonly XiuEntry[] = data.entries

const byName = new Map(XIU.map((x) => [x.name as string, x]))

export function xiuByName(name: string): XiuEntry {
  const x = byName.get(name)
  if (!x) throw new Error(`找不到星宿：${name}`)
  return x
}
