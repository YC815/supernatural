import { describe, expect, it } from 'vitest'
import type { BirthInput, Fact, Topic } from '@/core/types'
import { horary } from '@/engines/horary'
import { natal } from '@/engines/natal'
import { LILLY_HOUSES, LILLY_PLANETS } from './index'
import { ASTRO_TRANSLATION_IDS, ASTRO_TRANSLATION_META, translateFact } from './translations'

const TOPICS: Topic[] = ['感情', '事業', '財運', '健康', '學業', '其他']
const ctx = { rng: () => 0.5, now: new Date(0) }
const START = Date.UTC(2024, 0, 1)

function expectTranslated(facts: Fact[]) {
  for (const f of facts) {
    const t = translateFact(f.id)
    expect(t, f.id).toBeTypeOf('string')
    expect(t!.trim().length, f.id).toBeGreaterThan(0)
  }
}

function birth(instant: string, lat: number, lon: number, timeKnown: boolean): BirthInput {
  return {
    instant,
    localCivil: instant.slice(0, 16),
    trueSolar: instant.slice(0, 16),
    timeKnown,
    latitude: lat,
    longitude: lon,
    timezone: 'UTC',
    gender: 'female',
  }
}

describe('古典占星白話譯文', () => {
  it('key 恰為十二宮加七星', () => {
    const expected = [
      ...LILLY_HOUSES.map((h) => `astro.house.${h.number}`),
      ...LILLY_PLANETS.map((p) => `astro.planet.${p.id}`),
    ]
    expect(ASTRO_TRANSLATION_IDS).toHaveLength(19)
    expect([...ASTRO_TRANSLATION_IDS].sort()).toEqual(expected.sort())
  })

  it('十二宮與七星的 natal、horary Fact id 全部查得到非空譯文', () => {
    for (let n = 1; n <= 12; n++) {
      expectTranslated([{ id: `natal.house.${n}` }, { id: `horary.house.${n}` }] as Fact[])
    }
    for (const p of LILLY_PLANETS) {
      expectTranslated([
        { id: `natal.house.1.planet.${p.id}` },
        { id: `natal.house.1.ruler.${p.id}` },
        { id: `natal.luminary.${p.id}` },
        { id: `horary.significator.querent.${p.id}` },
        { id: `horary.significator.quesited.${p.id}` },
      ] as Fact[])
    }
  })

  it('natal：多組出生時刻與緯度、六個議題、時辰不詳，engine 產出的每個 Fact id 都有譯文', () => {
    const seenPlanets = new Set<string>()
    const seenHouses = new Set<string>()
    for (let i = 0; i < 80; i++) {
      const instant = new Date(START + i * 4.7 * 86400000 + i * 3600000 * 5).toISOString()
      for (const topic of TOPICS) {
        for (const known of [true, false]) {
          const chart = natal.cast(birth(instant, i % 2 ? 25 : 51.5, i % 2 ? 121.5 : -0.12, known), ctx)
          const facts = natal.annotate(chart, { topic, timeframe: '不限' })
          expectTranslated(facts)
          for (const f of facts) {
            if (/\.(planet|ruler|luminary)\./.test(f.id)) seenPlanets.add(f.id.split('.').pop()!)
            if (/^natal\.house\.\d+$/.test(f.id)) seenHouses.add(f.id)
          }
        }
      }
    }
    expect(seenPlanets.size).toBe(7)
    expect(seenHouses.size).toBe(6)
  })

  it('horary：多組提問時刻、六個議題，engine 產出的每個 Fact id 都有譯文，涵蓋七星', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 200; i++) {
      const askedAt = new Date(START + i * 3.3 * 86400000 + i * 3600000 * 7).toISOString()
      for (const topic of TOPICS) {
        const chart = horary.cast(
          { text: 'x', topic, timeframe: '不限', askedAt, latitude: 51.5, longitude: -0.12, timezone: 'Europe/London' },
          ctx,
        )
        const facts = horary.annotate(chart, { topic, timeframe: '不限' })
        expectTranslated(facts)
        for (const f of facts) if (f.id.includes('.significator.')) seen.add(f.id.split('.').pop()!)
      }
    }
    expect(seen.size).toBe(7)
  })

  it('meta.translator 為 llm，日期為 2026-11-20', () => {
    expect(ASTRO_TRANSLATION_META.translator).toBe('llm')
    expect(ASTRO_TRANSLATION_META.date).toBe('2026-11-20')
  })

  it('查無的 id 回傳 undefined', () => {
    expect(translateFact('natal.house.13')).toBeUndefined()
    expect(translateFact('natal.luminary.Pluto')).toBeUndefined()
    expect(translateFact('horary.consideration.moon-void-of-course')).toBeUndefined()
    expect(translateFact('toString')).toBeUndefined()
  })
})
