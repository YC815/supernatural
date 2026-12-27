import { describe, expect, it } from 'vitest'
import type { BirthInput, Fact, Focus } from '@/core/types'
import { bazi } from '@/engines/bazi'
import { DITIANSUI, ZIPING } from './index'
import { BAZI_TRANSLATION_IDS, BAZI_TRANSLATION_META, translateFact } from './translations'

const focus: Focus = { topic: '事業', timeframe: '不限' }
const ctx = { rng: () => 0.5, now: new Date(0) }

function input(trueSolar: string, gender: BirthInput['gender'], timeKnown = true): BirthInput {
  return {
    instant: '2000-01-01T00:00:00Z',
    localCivil: trueSolar,
    trueSolar,
    timeKnown,
    latitude: 25,
    longitude: 121.5,
    timezone: 'Asia/Taipei',
    gender,
  }
}

function expectTranslated(facts: Fact[]) {
  for (const f of facts) {
    const t = translateFact(f.id)
    expect(t, f.id).toBeTypeOf('string')
    expect(t!.trim().length, f.id).toBeGreaterThan(0)
  }
}

describe('八字白話譯文', () => {
  it('key 恰為十個日主天干、八個格局、八個格局取運', () => {
    const expected = [
      ...DITIANSUI.map((e) => `bazi.daymaster.${e.gan}`),
      ...ZIPING.map((e) => `bazi.geju.${e.geju}`),
      ...ZIPING.map((e) => `bazi.geju.${e.geju}.yun`),
    ]
    expect(BAZI_TRANSLATION_IDS).toHaveLength(26)
    expect([...BAZI_TRANSLATION_IDS].sort()).toEqual(expected.sort())
  })

  it('整年逐日排盤（男女、含時辰不詳）：每個 Fact id 都有非空譯文，涵蓋十日主與八格局', () => {
    const seen = new Set<string>()
    for (let d = 0; d < 366; d++) {
      const ymd = new Date(Date.UTC(2024, 0, 1 + d)).toISOString().slice(0, 10)
      for (const gender of ['male', 'female'] as const) {
        for (const known of [true, false]) {
          const facts = bazi.annotate(bazi.cast(input(`${ymd}T12:00`, gender, known), ctx), focus)
          expectTranslated(facts)
          for (const f of facts) seen.add(f.id)
        }
      }
    }
    for (const e of DITIANSUI) expect(seen.has(`bazi.daymaster.${e.gan}`), e.gan).toBe(true)
    for (const e of ZIPING) expect(seen.has(`bazi.geju.${e.geju}`), e.geju).toBe(true)
  })

  it('meta.translator 為 llm，日期為 2026-11-20', () => {
    expect(BAZI_TRANSLATION_META.translator).toBe('llm')
    expect(BAZI_TRANSLATION_META.date).toBe('2026-11-20')
  })

  it('查無的 id 回傳 undefined', () => {
    expect(translateFact('bazi.daymaster.子')).toBeUndefined()
    expect(translateFact('bazi.geju.nope')).toBeUndefined()
    expect(translateFact('toString')).toBeUndefined()
  })
})
