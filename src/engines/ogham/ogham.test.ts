import { describe, expect, it } from 'vitest'
import { createRng } from '@/core/rng'
import type { CastContext, Focus, QuestionInput, Rng } from '@/core/types'
import { OGHAM, oghamById } from '@/data/ogham'
import { OGHAM_TRANSLATION_KEYS, translateFact } from '@/data/ogham/translations'
import { ogham } from './index'

// 對照來源：https://archive.org/details/auraicept00calduoft（Calder 1917，Ballymote 本 Bríatharogam Morainn mic Moín，pp.277-285；字母順序見 https://en.wikipedia.org/wiki/Ogham）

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

describe('ogham 資料完整性', () => {
  it('共 20 筆、id 唯一', () => {
    expect(OGHAM).toHaveLength(20)
    expect(new Set(OGHAM.map((x) => x.id)).size).toBe(20)
  })

  it('每筆都有中文譯文，且無多餘譯文', () => {
    expect([...OGHAM_TRANSLATION_KEYS].sort()).toEqual(OGHAM.map((x) => x.id).sort())
  })
})

describe('ogham engine', () => {
  it('固定 seed 可重現', () => {
    const a = ogham.cast(input, ctxOf('seed-1'))
    expect(ogham.cast(input, ctxOf('seed-1'))).toEqual(a)
    expect(ogham.cast(input, ctxOf('seed-2'))).not.toEqual(a)
  })

  it('不重複抽取、張數與位置正確', () => {
    for (let i = 0; i < 50; i++) {
      const chart = ogham.cast(input, ctxOf(`dup-${i}`))
      const ids = chart.fews.map((x) => x.fidId)
      expect(ids).toHaveLength(3)
      expect(new Set(ids).size).toBe(3)
      expect(chart.fews.map((x) => x.position)).toEqual(['past', 'present', 'future'])
      for (const id of ids) expect(() => oghamById(id)).not.toThrow()
    }
  })

  it('rng 呼叫次數 = 19（只洗牌）', () => {
    let n = 0
    const base = createRng('count')
    const rng: Rng = () => {
      n++
      return base()
    }
    ogham.cast(input, { rng, now: NOW })
    expect(n).toBe(19)
  })

  it('annotate 的 Fact id 唯一、符合格式、可查到譯文', () => {
    for (let i = 0; i < 20; i++) {
      const chart = ogham.cast(input, ctxOf(`ann-${i}`))
      const facts = ogham.annotate(chart, focus)
      expect(facts).toHaveLength(3)
      expect(new Set(facts.map((f) => f.id)).size).toBe(3)
      expect(facts).toEqual(ogham.annotate(chart, focus))
      for (const [j, f] of facts.entries()) {
        expect(f.id).toBe(`ogham.pos.${chart.fews[j].position}.fid.${chart.fews[j].fidId}`)
        expect(f.statement.length).toBeGreaterThan(0)
        expect(f.source.length).toBeGreaterThan(0)
        expect(f.topics).toEqual(['感情'])
        expect(translateFact(f.id)).toBeTruthy()
      }
    }
    expect(translateFact('ogham.pos.past.fid.nope')).toBeUndefined()
  })
})
