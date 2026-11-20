/**
 * 奇門遁甲斷語：《奇門遁甲統宗》卷二九星／八門所主、八神類神；《煙波釣叟歌》九星吉凶與格局歌訣。
 * 出處、版本、授權記在 texts.json 的 meta 欄位（JSON 不能寫註解）。
 */
import dataset from './texts.json'
import type { QimenTextDataset, QimenTextEntry } from './types'

export type { QimenTextDataset, QimenTextEntry, QimenTextSource } from './types'

const data = dataset as unknown as QimenTextDataset

export const QIMEN_TEXT_META = data.meta

export const QIMEN_TEXT_KEYS: readonly string[] = Object.keys(data.entries)

/** key 例：'door.開門'、'pattern.門迫'。查無即丟錯：資料缺漏是程式錯誤。 */
export function qimenText(key: string): QimenTextEntry {
  if (!Object.hasOwn(data.entries, key)) throw new Error(`奇門斷語缺 key：${key}`)
  return data.entries[key]
}
