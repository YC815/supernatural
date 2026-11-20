import { describe, expect, it } from 'vitest'
import { DAY_SIGNS, TONES, TZOLKIN_SOURCE } from './index'

describe('Tzolk\'in 資料', () => {
  it('20 個日名、13 個調性，index/tone 連續且 id 不重複', () => {
    expect(DAY_SIGNS).toHaveLength(20)
    DAY_SIGNS.forEach((s, i) => expect(s.index).toBe(i))
    expect(new Set(DAY_SIGNS.map((s) => s.id)).size).toBe(20)
    expect(TONES.map((t) => t.tone)).toEqual(Array.from({ length: 13 }, (_, i) => i + 1))
  })

  it('日名順序：Imix 首、Ajaw 末（Landa 日名表順序）', () => {
    expect(DAY_SIGNS[0].name).toBe('Imix')
    expect(DAY_SIGNS[1].name).toBe("Ik'")
    expect(DAY_SIGNS[19].name).toBe('Ajaw')
  })

  it('白話欄位皆非空且標 llm', () => {
    for (const s of DAY_SIGNS) {
      expect(s.meaning.length).toBeGreaterThan(10)
      expect(s.translator).toBe('llm')
    }
    for (const t of TONES) {
      expect(t.meaning.length).toBeGreaterThan(5)
      expect(t.translator).toBe('llm')
    }
    expect(TZOLKIN_SOURCE).toContain('llm')
  })
})
