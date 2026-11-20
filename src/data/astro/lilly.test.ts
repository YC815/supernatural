import { describe, expect, it } from 'vitest'
import {
  LILLY_CONSIDERATIONS,
  LILLY_HOUSES,
  LILLY_META,
  LILLY_PLANETS,
  houseFact,
  lillyHouse,
  lillyPlanet,
  planetFact,
} from './index'

// 對照來源：en.wikisource.org 頁面轉錄 Page:Christian_Astrology_(Lilly,_1659).djvu/74–108，
// 以下抽查字串皆取自該頁原文（頁面品質 level 1，OCR 拼法照留）。

describe('Lilly 資料結構', () => {
  it('meta 欄位齊全', () => {
    for (const k of ['title', 'source', 'version', 'license', 'processing'] as const) {
      expect(LILLY_META[k].length).toBeGreaterThan(0)
    }
  })

  it('十二宮 1–12 連續、各有非空原文', () => {
    expect(LILLY_HOUSES.map((h) => h.number)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1))
    for (const h of LILLY_HOUSES) {
      expect(h.statement.length).toBeGreaterThan(100)
      expect(h.statement).not.toMatch(/[{}<>]|An Introduction to Astrologie/)
    }
  })

  it('七星齊全、原文非空、不含下一個 [小標]', () => {
    expect(LILLY_PLANETS.map((p) => p.id).sort()).toEqual([
      'Jupiter',
      'Mars',
      'Mercury',
      'Moon',
      'Saturn',
      'Sun',
      'Venus',
    ])
    for (const p of LILLY_PLANETS) {
      expect(p.statement.length).toBeGreaterThan(30)
      expect(p.statement).not.toMatch(/\[[A-Za-z]/)
    }
  })

  it('原文抽查：各宮開頭、各星性質', () => {
    expect(
      lillyHouse(1).statement.startsWith('The first house, which containeth all that part of Heaven'),
    ).toBe(true)
    expect(lillyHouse(7).statement.startsWith('It giveth judgment of Marriage')).toBe(true)
    expect(lillyHouse(10).statement.startsWith('Commonly it personateth Kings, Princes')).toBe(true)
    expect(lillyHouse(12).statement.startsWith('It hath signification of private Enemies')).toBe(true)
    expect(lillyPlanet('Saturn').statement).toContain('the greater Infortune')
    expect(lillyPlanet('Jupiter').statement).toContain('the greater Fortune')
    expect(lillyPlanet('Mars').statement).toContain('the lesser Infortune')
    expect(lillyPlanet('Venus').statement).toContain('the lesser Fortune')
    expect(lillyPlanet('Moon').statement).toBe(
      'She is Feminine, Nocturnal Planet, Cold, Moyst and Flegmatique.',
    )
    expect(lillyPlanet('Sun').statement.startsWith('He is naturally Hot, Dry')).toBe(true)
  })

  it('Considerations 條文目前沒有可用原文：資料為空', () => {
    expect(LILLY_CONSIDERATIONS).toHaveLength(0)
  })
})

describe('Fact 建構', () => {
  it('houseFact：statement = 原文，source 為 作者《書名》·章節', () => {
    const f = houseFact(7, 'natal.house.7', '感情')
    expect(f.statement).toBe(lillyHouse(7).statement)
    expect(f.source).toBe('William Lilly《Christian Astrology》·Book I Chap. VII 十二宮·第 7 宮')
    expect(f.polarity).toBeNull()
    expect(f.topics).toEqual(['感情'])
  })

  it('planetFact：月亮章號保留原書寫法 XIIII', () => {
    const f = planetFact('Moon', 'x', '其他')
    expect(f.source).toBe('William Lilly《Christian Astrology》·Book I Chap. XIIII 月亮·Nature')
    expect(f.statement).toBe(lillyPlanet('Moon').statement)
  })
})
