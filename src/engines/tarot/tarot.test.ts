import { describe, expect, it } from 'vitest'
import { createRng } from '@/core/rng'
import type { CastContext, Focus, Rng } from '@/core/types'
import { CELTIC_CROSS_POSITIONS, cardById } from '@/data/tarot'
import { chartFromPicks, shuffleDeck, spreadPositions, tarot } from './index'

const NOW = new Date('2026-01-01T00:00:00Z')
const focus: Focus = { topic: '感情', timeframe: '不限' }

const ctxOf = (seed: string): CastContext => ({ rng: createRng(seed), now: NOW })

/** 包一層計數的 rng。 */
function counting(rng: Rng): { rng: Rng; calls: () => number } {
  let n = 0
  return {
    rng: () => {
      n++
      return rng()
    },
    calls: () => n,
  }
}

describe('塔羅 engine：cast', () => {
  it('固定 seed 可重現', () => {
    const a = tarot.cast({ spread: 'celtic-cross' }, ctxOf('seed-1'))
    const b = tarot.cast({ spread: 'celtic-cross' }, ctxOf('seed-1'))
    expect(a).toEqual(b)
    expect(tarot.cast({ spread: 'celtic-cross' }, ctxOf('seed-2'))).not.toEqual(a)
  })

  it('不重複抽牌（跑多組 seed）', () => {
    for (let i = 0; i < 50; i++) {
      const chart = tarot.cast({ spread: 'celtic-cross' }, ctxOf(`dup-${i}`))
      const ids = chart.cards.map((c) => c.cardId)
      expect(new Set(ids).size).toBe(ids.length)
      for (const id of ids) expect(() => cardById(id)).not.toThrow()
    }
  })

  it('張數與位置正確', () => {
    const three = tarot.cast({ spread: 'three' }, ctxOf('x'))
    expect(three.spread).toBe('three')
    expect(three.cards.map((c) => c.position)).toEqual(['past', 'present', 'future'])

    const celtic = tarot.cast({ spread: 'celtic-cross' }, ctxOf('x'))
    expect(celtic.cards.map((c) => c.position)).toEqual(CELTIC_CROSS_POSITIONS.map((p) => p.key))
  })

  it('rng 呼叫次數 = 77 + N', () => {
    for (const [spread, n] of [['three', 3], ['celtic-cross', 10]] as const) {
      const c = counting(createRng('count'))
      tarot.cast({ spread }, { rng: c.rng, now: NOW })
      expect(c.calls()).toBe(77 + n)
    }
  })

  it('逆位門檻：rng() < 0.5 為逆位', () => {
    // 前 77 次洗牌給 0（每次與最前面交換），之後 3 次依序給 0.49、0.5、0.99
    const seq = [...Array(77).fill(0), 0.49, 0.5, 0.99]
    let i = 0
    const chart = tarot.cast({ spread: 'three' }, { rng: () => seq[i++], now: NOW })
    expect(chart.cards.map((c) => c.reversed)).toEqual([true, false, false])
    expect(i).toBe(80)
  })

  it('不依賴 ctx.now', () => {
    const a = tarot.cast({ spread: 'three' }, { rng: createRng('t'), now: new Date(0) })
    const b = tarot.cast({ spread: 'three' }, { rng: createRng('t'), now: new Date(2e12) })
    expect(a).toEqual(b)
  })
})

describe('塔羅 engine：annotate', () => {
  const FACT_ID = /^tarot\.pos\.[a-z-]+\.(meaning|card\.[a-z0-9-]+\.(upright|reversed))$/

  it('三張牌陣：3 筆牌義 Fact，id 格式與原文正確', () => {
    const chart = tarot.cast({ spread: 'three' }, ctxOf('ann-3'))
    const facts = tarot.annotate(chart, focus)
    expect(facts).toHaveLength(3)
    chart.cards.forEach((c, i) => {
      const side = c.reversed ? 'reversed' : 'upright'
      const card = cardById(c.cardId)
      expect(facts[i].id).toBe(`tarot.pos.${c.position}.card.${c.cardId}.${side}`)
      expect(facts[i].statement).toBe(c.reversed ? card.reversed : card.upright)
      expect(facts[i].source).toBe(
        `Waite《The Pictorial Key to the Tarot》·${card.nameEn}·${c.reversed ? '逆位' : '正位'}`,
      )
      expect(facts[i].polarity).toBeNull()
      expect(facts[i].topics).toEqual(['感情'])
    })
  })

  it('凱爾特十字：20 筆，每張牌義前面有位置說明，statement 等於資料檔原文', () => {
    const chart = tarot.cast({ spread: 'celtic-cross' }, ctxOf('ann-10'))
    const facts = tarot.annotate(chart, focus)
    expect(facts).toHaveLength(20)
    CELTIC_CROSS_POSITIONS.forEach((p, i) => {
      const pos = facts[i * 2]
      expect(pos.id).toBe(`tarot.pos.${p.key}.meaning`)
      expect(pos.statement).toBe(p.text)
      expect(pos.source).toBe('Waite《The Pictorial Key to the Tarot》·An Ancient Celtic Method of Divination')
      expect(facts[i * 2 + 1].id).toContain(`tarot.pos.${p.key}.card.${chart.cards[i].cardId}.`)
    })
  })

  it('id 格式合規且同盤唯一、可重現', () => {
    for (const spread of ['three', 'celtic-cross'] as const) {
      for (let i = 0; i < 30; i++) {
        const chart = tarot.cast({ spread }, ctxOf(`uniq-${i}`))
        const facts = tarot.annotate(chart, focus)
        const ids = facts.map((f) => f.id)
        expect(new Set(ids).size).toBe(ids.length)
        for (const id of ids) expect(id).toMatch(FACT_ID)
        expect(tarot.annotate(chart, focus)).toEqual(facts)
      }
    }
  })

  it('topics 跟著 focus 走', () => {
    const chart = tarot.cast({ spread: 'three' }, ctxOf('topic'))
    for (const f of tarot.annotate(chart, { topic: '事業', timeframe: '今年' })) {
      expect(f.topics).toEqual(['事業'])
    }
  })

  it('原書無逆位條文的牌（聖杯二）逆位時沿用正位原文並在出處註明', () => {
    const chart = { spread: 'three' as const, cards: [{ position: 'past', cardId: 'cups-02', reversed: true }] }
    const [fact] = tarot.annotate(chart, focus)
    expect(fact.id).toBe('tarot.pos.past.card.cups-02.reversed')
    expect(fact.statement).toBe(cardById('cups-02').upright)
    expect(fact.source).toContain('原書無逆位條文')
  })
})

describe('塔羅 engine：中繼資料', () => {
  it('id、kind、version、school', () => {
    expect(tarot.id).toBe('tarot')
    expect(tarot.kind).toBe('divination')
    expect(tarot.version).toBe('1.0.0')
    expect(tarot.school).toEqual({
      deck: 'Rider-Waite-Smith 1909',
      meanings: 'Waite《The Pictorial Key to the Tarot》1911',
      reversals: '採用',
      shuffle: 'Fisher-Yates',
    })
  })
})

describe('塔羅 engine：逐步 API', () => {
  it('shuffleDeck 回傳 78 張不重複，且與 cast 的牌序一致', () => {
    const deck = shuffleDeck(createRng('step-1'))
    expect(deck).toHaveLength(78)
    expect(new Set(deck).size).toBe(78)
    const chart = tarot.cast({ spread: 'three' }, ctxOf('step-1'))
    expect(chart.cards.map((c) => c.cardId)).toEqual(deck.slice(0, 3))
  })

  it('spreadPositions 與 chartFromPicks 對得上', () => {
    expect(spreadPositions('three').map((p) => p.labelZh)).toEqual(['過去', '現在', '未來'])
    expect(spreadPositions('celtic-cross')).toHaveLength(10)
    const picks = shuffleDeck(createRng('x'))
      .slice(0, 3)
      .map((cardId, i) => ({ cardId, reversed: i === 1 }))
    const chart = chartFromPicks('three', picks)
    expect(chart.cards.map((c) => c.position)).toEqual(spreadPositions('three').map((p) => p.key))
    expect(chart.cards[1].reversed).toBe(true)
  })

  it('張數不符丟錯', () => {
    expect(() => chartFromPicks('three', [{ cardId: 'major-00-fool', reversed: false }])).toThrow()
  })
})
