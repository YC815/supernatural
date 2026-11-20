import { describe, expect, it } from 'vitest'
import type { Focus } from '@/core/types'
import { chartFromRitual, qian } from '@/engines/qian'
import { QIAN_LOTS } from './index'
import { QIAN_TRANSLATION_IDS, QIAN_TRANSLATION_META, translateFact } from './translations'

const focus: Focus = { topic: '事業', timeframe: '不限' }

function factsOf(lot: number) {
  return qian.annotate(chartFromRitual(['聖筊'], [{ lot, confirm: '聖筊' }]), focus)
}

describe('觀音一百籤白話譯文', () => {
  it('100 籤 engine 實際產生的每個 Fact id 都查得到非空譯文，且 key 無多餘', () => {
    const seen: string[] = []
    for (const l of QIAN_LOTS) {
      const facts = factsOf(l.number)
      expect(facts.length, `第${l.number}籤`).toBeGreaterThanOrEqual(2)
      for (const f of facts) {
        const t = translateFact(f.id)
        expect(t, f.id).toBeTypeOf('string')
        expect(t!.trim().length, f.id).toBeGreaterThan(0)
        expect(t, f.id).not.toMatch(/[\r\n]/)
        seen.push(f.id)
      }
    }
    expect(seen).toHaveLength(QIAN_TRANSLATION_IDS.length)
    expect([...QIAN_TRANSLATION_IDS].sort()).toEqual([...seen].sort())
  })

  it('每籤都有籤詩與典故譯文', () => {
    for (const l of QIAN_LOTS) {
      expect(translateFact(`qian.lot.${l.number}.poem`), `第${l.number}籤`).toBeTypeOf('string')
      expect(translateFact(`qian.lot.${l.number}.story`), `第${l.number}籤`).toBeTypeOf('string')
    }
  })

  it('meta.translator 為 llm，並載明日期與授權', () => {
    expect(QIAN_TRANSLATION_META.translator).toBe('llm')
    expect(QIAN_TRANSLATION_META.date).toBe('2026-11-20')
    expect(QIAN_TRANSLATION_META.license.length).toBeGreaterThan(0)
  })

  it('查無的 id 回傳 undefined', () => {
    expect(translateFact('qian.lot.101.poem')).toBeUndefined()
    expect(translateFact('toString')).toBeUndefined()
  })
})
