/**
 * 離線城市表。出處、版本、授權記在 cities.json 的 meta 欄位。
 * 這是參考資料，不是原典。
 */
import dataset from './cities.json'

export interface City {
  /** 中文名 */
  name: string
  nameEn: string
  latitude: number
  longitude: number
  /** IANA 時區 */
  timezone: string
}

interface CityDataset {
  meta: { title: string; source: string; version: string; license: string }
  cities: City[]
}

const data = dataset as CityDataset

export const CITIES_META = data.meta

export const CITIES: readonly City[] = data.cities

/** 比對用正規化：去空白、轉小寫、「臺」視同「台」。 */
function normalize(s: string): string {
  return s.trim().toLowerCase().replace(/臺/g, '台')
}

/** 以中文名或英文名精確查找（不分大小寫，臺／台通用）。 */
export function findCity(name: string): City | undefined {
  const key = normalize(name)
  return CITIES.find((c) => normalize(c.name) === key || normalize(c.nameEn) === key)
}

/** 子字串搜尋；名稱開頭相符者排前面。空字串回傳空陣列。 */
export function searchCities(query: string): City[] {
  const key = normalize(query)
  if (key === '') return []
  const hits = CITIES.filter(
    (c) => normalize(c.name).includes(key) || normalize(c.nameEn).includes(key),
  )
  const starts = (c: City) =>
    normalize(c.name).startsWith(key) || normalize(c.nameEn).startsWith(key)
  return [...hits.filter(starts), ...hits.filter((c) => !starts(c))]
}
