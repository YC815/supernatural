import { describe, expect, it } from 'vitest'
import { createRng } from '@/core/rng'
import type { CastContext, Focus, QuestionInput, Rng } from '@/core/types'
import { RUNES, runeById } from '@/data/runes'
import { RUNES_TRANSLATION_KEYS, translateFact } from '@/data/runes/translations'
import { runes } from './index'

// 對照來源：https://en.wikisource.org/wiki/Rune_poems（Dickins 1915《Runic and Heroic Poems》，OE 詩前 24 節對應 Elder Futhark 24 符文；符文名與順序另見 https://en.wikipedia.org/wiki/Elder_Futhark）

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

describe('runes 資料完整性', () => {
  it('共 24 筆、id 唯一', () => {
    expect(RUNES).toHaveLength(24)
    expect(new Set(RUNES.map((x) => x.id)).size).toBe(24)
  })

  it('每筆都有中文譯文，且無多餘譯文', () => {
    expect([...RUNES_TRANSLATION_KEYS].sort()).toEqual(RUNES.map((x) => x.id).sort())
  })
})

describe('runes engine', () => {
  it('固定 seed 可重現', () => {
    const a = runes.cast(input, ctxOf('seed-1'))
    expect(runes.cast(input, ctxOf('seed-1'))).toEqual(a)
    expect(runes.cast(input, ctxOf('seed-2'))).not.toEqual(a)
  })

  it('不重複抽取、張數與位置正確', () => {
    for (let i = 0; i < 50; i++) {
      const chart = runes.cast(input, ctxOf(`dup-${i}`))
      const ids = chart.runes.map((x) => x.runeId)
      expect(ids).toHaveLength(3)
      expect(new Set(ids).size).toBe(3)
      expect(chart.runes.map((x) => x.position)).toEqual(['past', 'present', 'future'])
      for (const id of ids) expect(() => runeById(id)).not.toThrow()
    }
  })

  it('rng 呼叫次數 = 23（只洗牌）', () => {
    let n = 0
    const base = createRng('count')
    const rng: Rng = () => {
      n++
      return base()
    }
    runes.cast(input, { rng, now: NOW })
    expect(n).toBe(23)
  })

  it('annotate 的 Fact id 唯一、符合格式、可查到譯文', () => {
    for (let i = 0; i < 20; i++) {
      const chart = runes.cast(input, ctxOf(`ann-${i}`))
      const facts = runes.annotate(chart, focus)
      expect(facts).toHaveLength(3)
      expect(new Set(facts.map((f) => f.id)).size).toBe(3)
      expect(facts).toEqual(runes.annotate(chart, focus))
      for (const [j, f] of facts.entries()) {
        expect(f.id).toBe(`runes.pos.${chart.runes[j].position}.rune.${chart.runes[j].runeId}`)
        expect(f.statement.length).toBeGreaterThan(0)
        expect(f.source.length).toBeGreaterThan(0)
        expect(f.topics).toEqual(['感情'])
        expect(translateFact(f.id)).toBeTruthy()
      }
    }
    expect(translateFact('runes.pos.past.rune.nope')).toBeUndefined()
  })
})
