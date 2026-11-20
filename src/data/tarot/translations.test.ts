import { describe, expect, it } from 'vitest'
import { createRng } from '@/core/rng'
import type { Fact, Focus } from '@/core/types'
import { chartFromPicks, spreadPositions, tarot } from '@/engines/tarot'
import type { SpreadId } from '@/engines/tarot'
import { CELTIC_CROSS_POSITIONS, TAROT_CARDS } from './index'
import { TAROT_TRANSLATION_IDS, TAROT_TRANSLATION_META, translateFact } from './translations'

const focus: Focus = { topic: '感情', timeframe: '不限' }
const NOW = new Date('2026-01-01T00:00:00Z')

function expectTranslated(facts: Fact[]) {
  for (const f of facts) {
    const t = translateFact(f.id)
    expect(t, f.id).toBeTypeOf('string')
    expect(t!.trim().length, f.id).toBeGreaterThan(0)
  }
}

describe('塔羅白話譯文', () => {
  it('key 恰為每張牌正位、有原文的逆位，加上十個位置說明', () => {
    const expected: string[] = []
    for (const c of TAROT_CARDS) {
      expected.push(`tarot.card.${c.id}.upright`)
      if (c.reversed !== null) expected.push(`tarot.card.${c.id}.reversed`)
    }
    for (const p of CELTIC_CROSS_POSITIONS) expected.push(`tarot.pos.${p.key}.meaning`)
    expect(TAROT_TRANSLATION_IDS).toHaveLength(78 + 77 + 10)
    expect([...TAROT_TRANSLATION_IDS].sort()).toEqual(expected.sort())
  })

  it('78 張牌正逆位 × 兩種牌陣的所有位置，engine 產出的每個 Fact id 都有非空譯文', () => {
    const spreads: SpreadId[] = ['three', 'celtic-cross']
    for (const spread of spreads) {
      const n = spreadPositions(spread).length
      for (const reversed of [false, true]) {
        // 輪轉：每張牌都會出現在每個位置至少一次
        for (let offset = 0; offset < TAROT_CARDS.length; offset++) {
          const picks = Array.from({ length: n }, (_, i) => ({
            cardId: TAROT_CARDS[(offset + i) % TAROT_CARDS.length].id,
            reversed,
          }))
          expectTranslated(tarot.annotate(chartFromPicks(spread, picks), focus))
        }
      }
    }
  })

  it('cups-02 逆位沿用正位條文，譯文等於正位譯文', () => {
    const [f] = tarot.annotate(
      chartFromPicks('three', [
        { cardId: 'cups-02', reversed: true },
        { cardId: 'cups-01', reversed: false },
        { cardId: 'cups-03', reversed: false },
      ]),
      focus,
    )
    expect(translateFact(f.id)).toBe(translateFact('tarot.pos.past.card.cups-02.upright'))
  })

  it('固定 seed 抽牌，Fact 全部查得到譯文', () => {
    for (const seed of ['a', 'b', 'c', 'seed-4', 'seed-5']) {
      for (const spread of ['three', 'celtic-cross'] as const) {
        const chart = tarot.cast({ spread }, { rng: createRng(seed), now: NOW })
        expectTranslated(tarot.annotate(chart, focus))
      }
    }
  })

  it('meta.translator 為 llm，日期為 2026-11-20', () => {
    expect(TAROT_TRANSLATION_META.translator).toBe('llm')
    expect(TAROT_TRANSLATION_META.date).toBe('2026-11-20')
  })

  it('查無的 id 回傳 undefined', () => {
    expect(translateFact('tarot.pos.nope.meaning')).toBeUndefined()
    expect(translateFact('tarot.pos.past.card.nope.upright')).toBeUndefined()
    expect(translateFact('toString')).toBeUndefined()
  })
})
