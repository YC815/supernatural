import { describe, expect, it } from 'vitest'
import { createRng } from '@/core/rng'
import type { CastContext, Focus, QuestionInput, Rng } from '@/core/types'
import { LENORMAND_CARDS, lenormandCardById } from '@/data/lenormand'
import { LENORMAND_TRANSLATION_KEYS, translateFact } from '@/data/lenormand/translations'
import { lenormand } from './index'

// 對照來源：36 張牌序牌名：https://en.wikipedia.org/wiki/Lenormand_cards ；牌義見資料檔頭說明（無公有領域全文，為傳統關鍵詞）

const NOW = new Date('2026-01-01T00:00:00Z')
const focus: Focus = { topic: '感情', timeframe: '不限' }
const input: QuestionInput = {
  text: '測試',
  topic: '感情',
  timeframe: '不限',
  askedAt: NOW.toISOString(),
  latitude: 25,
  longitude: 121.5,
  timezone: 'Asia/Taipei',
}
const ctxOf = (seed: string): CastContext => ({ rng: createRng(seed), now: NOW })

describe('lenormand 資料完整性', () => {
  it('共 36 筆、id 唯一', () => {
    expect(LENORMAND_CARDS).toHaveLength(36)
    expect(new Set(LENORMAND_CARDS.map((x) => x.id)).size).toBe(36)
  })

  it('每筆都有中文譯文，且無多餘譯文', () => {
    expect([...LENORMAND_TRANSLATION_KEYS].sort()).toEqual(LENORMAND_CARDS.map((x) => x.id).sort())
  })
})

describe('lenormand engine', () => {
  it('固定 seed 可重現', () => {
    const a = lenormand.cast(input, ctxOf('seed-1'))
    expect(lenormand.cast(input, ctxOf('seed-1'))).toEqual(a)
    expect(lenormand.cast(input, ctxOf('seed-2'))).not.toEqual(a)
  })

  it('不重複抽取、張數與位置正確', () => {
    for (let i = 0; i < 50; i++) {
      const chart = lenormand.cast(input, ctxOf(`dup-${i}`))
      const ids = chart.cards.map((x) => x.cardId)
      expect(ids).toHaveLength(5)
      expect(new Set(ids).size).toBe(5)
      expect(chart.cards.map((x) => x.position)).toEqual(['pos1', 'pos2', 'pos3', 'pos4', 'pos5'])
      for (const id of ids) expect(() => lenormandCardById(id)).not.toThrow()
    }
  })

  it('rng 呼叫次數 = 35（只洗牌）', () => {
    let n = 0
    const base = createRng('count')
    const rng: Rng = () => {
      n++
      return base()
    }
    lenormand.cast(input, { rng, now: NOW })
    expect(n).toBe(35)
  })

  it('annotate 的 Fact id 唯一、符合格式、可查到譯文', () => {
    for (let i = 0; i < 20; i++) {
      const chart = lenormand.cast(input, ctxOf(`ann-${i}`))
      const facts = lenormand.annotate(chart, focus)
      expect(facts).toHaveLength(5)
      expect(new Set(facts.map((f) => f.id)).size).toBe(5)
      expect(facts).toEqual(lenormand.annotate(chart, focus))
      for (const [j, f] of facts.entries()) {
        expect(f.id).toBe(`lenormand.pos.${chart.cards[j].position}.card.${chart.cards[j].cardId}`)
        expect(f.statement.length).toBeGreaterThan(0)
        expect(f.source.length).toBeGreaterThan(0)
        expect(f.topics).toEqual(['感情'])
        expect(translateFact(f.id)).toBeTruthy()
      }
    }
    expect(translateFact('lenormand.pos.past.card.nope')).toBeUndefined()
  })
})
