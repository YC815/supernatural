import { describe, expect, it } from 'vitest'
import { CITIES, CITIES_META, findCity, searchCities } from './index'

describe('城市表', () => {
  it('meta 有出處、版本、授權', () => {
    expect(CITIES_META.source).not.toBe('')
    expect(CITIES_META.version).not.toBe('')
    expect(CITIES_META.license).not.toBe('')
  })

  it('台灣 22 縣市加上全球城市，總數足夠', () => {
    const taiwan = CITIES.filter((c) => c.timezone === 'Asia/Taipei')
    expect(taiwan).toHaveLength(22)
    expect(CITIES.length - taiwan.length).toBeGreaterThanOrEqual(55)
  })

  it('中文名、英文名各自唯一', () => {
    expect(new Set(CITIES.map((c) => c.name)).size).toBe(CITIES.length)
    expect(new Set(CITIES.map((c) => c.nameEn)).size).toBe(CITIES.length)
  })

  it('座標範圍合法、取到小數兩位', () => {
    for (const c of CITIES) {
      expect(Math.abs(c.latitude)).toBeLessThanOrEqual(90)
      expect(Math.abs(c.longitude)).toBeLessThanOrEqual(180)
      expect(Math.round(c.latitude * 100) / 100).toBe(c.latitude)
      expect(Math.round(c.longitude * 100) / 100).toBe(c.longitude)
    }
  })

  it('timezone 能被 Intl.DateTimeFormat 接受', () => {
    for (const c of CITIES) {
      expect(() => new Intl.DateTimeFormat('en-US', { timeZone: c.timezone })).not.toThrow()
    }
  })

  it('findCity 支援中文、英文、臺／台', () => {
    expect(findCity('台北')?.nameEn).toBe('Taipei')
    expect(findCity('臺南')?.nameEn).toBe('Tainan')
    expect(findCity('  tokyo ')?.name).toBe('東京')
    expect(findCity('不存在')).toBeUndefined()
  })

  it('searchCities 前綴優先，空字串回空陣列', () => {
    expect(searchCities('')).toEqual([])
    const r = searchCities('新')
    expect(r.map((c) => c.name)).toContain('新加坡')
    expect(r[0].name.startsWith('新')).toBe(true)
    expect(searchCities('york')[0].name).toBe('紐約')
  })
})
