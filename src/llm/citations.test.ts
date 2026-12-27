import { describe, expect, it } from 'vitest'
import { uncoveredFacts, validateNatalIntegration, validateStage1, validateStage2 } from './citations'
import { ichingReading, tarotReading } from './fixtures.test-util'
import type { Stage2 } from './schemas'

const readings = [ichingReading, tarotReading]

function stage2(factIds: string[], engine: 'iching' | 'tarot' = 'iching'): Stage2 {
  return {
    consensus: [{ text: 'c', citations: [{ engine, factIds }] }],
    conflicts: [],
    answer: [],
    advice: [],
  }
}

describe('validateStage1', () => {
  const facts = ichingReading.facts
  it('全部存在 → 空陣列', () => {
    const out = { verdict: 'v', points: [{ text: 't', factIds: ['iching.hex.1'] }] }
    expect(validateStage1(out, facts)).toEqual([])
  })
  it('回傳不存在的 id（去重）', () => {
    const out = {
      verdict: 'v',
      points: [
        { text: 't', factIds: ['iching.hex.1', 'bad.1'] },
        { text: 't', factIds: ['bad.1', 'bad.2'] },
      ],
    }
    expect(validateStage1(out, facts)).toEqual(['bad.1', 'bad.2'])
  })
})

describe('uncoveredFacts', () => {
  const facts = ichingReading.facts
  it('每筆 fact 都被引用 → 空陣列', () => {
    const out = {
      verdict: 'v',
      points: [
        { text: 't', factIds: ['iching.hex.1'] },
        { text: 't', factIds: ['iching.hex.2', 'iching.hex.1'] },
      ],
    }
    expect(uncoveredFacts(out, facts)).toEqual([])
  })
  it('回傳沒被任何 point 引用的 fact id（依 facts 順序）', () => {
    const out = { verdict: 'v', points: [{ text: 't', factIds: ['iching.hex.2'] }] }
    expect(uncoveredFacts(out, facts)).toEqual(['iching.hex.1'])
  })
})

describe('validateStage2', () => {
  it('全部存在且屬於所標 engine → 空陣列', () => {
    expect(validateStage2(stage2(['iching.hex.1']), readings)).toEqual([])
  })
  it('不存在的 id', () => {
    expect(validateStage2(stage2(['nope']), readings)).toEqual(['nope'])
  })
  it('id 屬於別的 engine → 視為無效', () => {
    expect(validateStage2(stage2(['tarot.card.1']), readings)).toEqual([
      'tarot.card.1',
    ])
  })
  it('conflicts.sides 也要檢查', () => {
    const out: Stage2 = {
      consensus: [],
      conflicts: [
        {
          text: 'x',
          sides: [{ engine: 'tarot', position: 'p', factIds: ['iching.hex.1'] }],
        },
      ],
      answer: [],
      advice: [],
    }
    expect(validateStage2(out, readings)).toEqual(['iching.hex.1'])
  })
})

describe('validateNatalIntegration', () => {
  it('檢查 portrait、topics、conflicts 的 id 與 engine 歸屬', () => {
    const out = {
      portrait: [{ text: 'p', citations: [{ engine: 'iching' as const, factIds: ['iching.hex.1'] }] }],
      topics: [{ topic: '個性' as const, text: 't', citations: [{ engine: 'tarot' as const, factIds: ['iching.hex.1'] }] }],
      consensus: [],
      conflicts: [{ text: 'c', sides: [{ engine: 'iching' as const, position: 'x', factIds: ['bad.9'] }] }],
      advice: [],
    }
    expect(validateNatalIntegration(out, readings)).toEqual(['iching.hex.1', 'bad.9'])
  })
})
