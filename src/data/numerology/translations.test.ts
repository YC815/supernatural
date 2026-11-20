import { describe, expect, it } from 'vitest'
import type { BirthInput, CastContext, Focus } from '@/core/types'
import { numerology } from '@/engines/numerology'
import { NUMEROLOGY_TRANSLATION_IDS, NUMEROLOGY_TRANSLATION_META, translateFact } from './translations'

const focus: Focus = { topic: '事業', timeframe: '不限' }
// numerology 不用 rng 與 now
const ctx = {} as CastContext

function birth(localCivil: string): BirthInput {
  return {
    instant: '2000-01-01T00:00:00Z',
    localCivil,
    trueSolar: localCivil,
    timeKnown: true,
    latitude: 25,
    longitude: 121.5,
    timezone: 'Asia/Taipei',
    gender: 'male',
  }
}

describe('生命靈數白話譯文', () => {
  it('key 為 1–9、11、22', () => {
    const expected = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22].map((n) => `numerology.lifepath.${n}`)
    expect([...NUMEROLOGY_TRANSLATION_IDS].sort()).toEqual(expected.sort())
  })

  it('掃過一批生日，engine 產出的每個 Fact 都有非空譯文，且涵蓋 1–9、11、22', () => {
    const seen = new Set<number>()
    for (let y = 1950; y <= 2030; y++) {
      for (let m = 1; m <= 12; m++) {
        for (const d of [1, 9, 15, 22, 28]) {
          const date = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}T12:00`
          const chart = numerology.cast(birth(date), ctx)
          seen.add(chart.lifePath)
          for (const f of numerology.annotate(chart, focus)) {
            const t = translateFact(f.id)
            expect(t, f.id).toBeTypeOf('string')
            expect(t!.trim().length, f.id).toBeGreaterThan(0)
          }
        }
      }
    }
    expect([...seen].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22])
  })

  it('meta.translator 為 llm，日期為 2026-11-20', () => {
    expect(NUMEROLOGY_TRANSLATION_META.translator).toBe('llm')
    expect(NUMEROLOGY_TRANSLATION_META.date).toBe('2026-11-20')
  })

  it('查無的 id 回傳 undefined', () => {
    expect(translateFact('numerology.lifepath.10')).toBeUndefined()
    expect(translateFact('toString')).toBeUndefined()
  })
})
