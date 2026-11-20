import { describe, expect, it } from 'vitest'
import { createRng } from '@/core/rng'
import type { Focus, Rng } from '@/core/types'
import { lotByNumber } from '@/data/qian'
import { chartFromRitual, drawLot, qian, throwBei, type Bei } from './index'

const focus: Focus = { topic: '事業', timeframe: '不限' }
const ctxOf = (rng: Rng) => ({ rng, now: new Date('2026-01-01T00:00:00Z') })

/** 依序回傳指定值的假 rng，並記錄呼叫次數；用完就丟錯，避免多吃亂數而不自知。 */
function scripted(values: number[]) {
  let calls = 0
  const rng: Rng = () => {
    if (calls >= values.length) throw new Error('假 rng 用盡')
    return values[calls++]
  }
  return { rng, calls: () => calls }
}

// 兩片筊的 rng 值：< 0.5 為平面朝上
const SHENG = [0.1, 0.9] // 一平一凸
const XIAO = [0.1, 0.2] // 兩平
const YIN = [0.9, 0.8] // 兩凸
const LOT_AT = (n: number) => (n - 0.5) / 100 // 讓 floor(x*100)+1 === n

describe('qian engine 基本資料', () => {
  it('id、kind、version、school', () => {
    expect(qian.id).toBe('qian')
    expect(qian.kind).toBe('divination')
    expect(qian.version).toBe('1.0.0')
    expect(qian.school).toEqual({
      lots: '觀音一百籤',
      bei: '先擲筊請示得聖筊，抽籤後再擲一筊確認，聖筊定籤、否則重抽',
      draw: '均勻抽 1–100',
    })
  })
})

describe('擲筊', () => {
  const beiOf = (pair: number[]): Bei => {
    // 請示第一擲就是該筊；聖筊才會停，其他情況補一個聖筊收尾
    const { rng } = scripted([...pair, ...SHENG, LOT_AT(1), ...SHENG])
    return qian.cast({}, ctxOf(rng)).ask[0]
  }

  it('一平一凸為聖筊', () => {
    expect(beiOf([0.1, 0.9])).toBe('聖筊')
    expect(beiOf([0.9, 0.1])).toBe('聖筊')
  })
  it('兩平為笑筊', () => {
    expect(beiOf(XIAO)).toBe('笑筊')
  })
  it('兩凸為陰筊', () => {
    expect(beiOf(YIN)).toBe('陰筊')
  })
  it('四種組合的比例為 聖:笑:陰 = 2:1:1', () => {
    const combos = [
      [0.1, 0.1],
      [0.1, 0.9],
      [0.9, 0.1],
      [0.9, 0.9],
    ]
    const tally: Record<string, number> = { 聖筊: 0, 笑筊: 0, 陰筊: 0 }
    for (const c of combos) tally[beiOf(c)]++
    expect(tally).toEqual({ 聖筊: 2, 笑筊: 1, 陰筊: 1 })
  })
})

describe('cast 流程', () => {
  it('請示第一擲聖筊、確認第一次聖筊：rng 呼叫 2 + 1 + 2 = 5 次', () => {
    const s = scripted([...SHENG, LOT_AT(37), ...SHENG])
    const chart = qian.cast({}, ctxOf(s.rng))
    expect(chart).toEqual({
      ask: ['聖筊'],
      draws: [{ lot: 37, confirm: '聖筊' }],
      lot: 37,
    })
    expect(s.calls()).toBe(5)
  })

  it('請示第 3 擲才聖筊：笑筊、陰筊都再擲，全部記錄', () => {
    const s = scripted([...XIAO, ...YIN, ...SHENG, LOT_AT(8), ...SHENG])
    const chart = qian.cast({}, ctxOf(s.rng))
    expect(chart.ask).toEqual(['笑筊', '陰筊', '聖筊'])
    expect(chart.lot).toBe(8)
    expect(s.calls()).toBe(2 * 3 + 1 + 2)
  })

  it('確認不過就重抽，不用重新請示', () => {
    const s = scripted([...SHENG, LOT_AT(10), ...YIN, LOT_AT(20), ...XIAO, LOT_AT(30), ...SHENG])
    const chart = qian.cast({}, ctxOf(s.rng))
    expect(chart.ask).toEqual(['聖筊'])
    expect(chart.draws).toEqual([
      { lot: 10, confirm: '陰筊' },
      { lot: 20, confirm: '笑筊' },
      { lot: 30, confirm: '聖筊' },
    ])
    expect(chart.lot).toBe(30)
    expect(s.calls()).toBe(2 + 3 * 3)
  })

  it('籤號邊界：rng 回 0 → 1、回 0.999 → 100', () => {
    const lo = qian.cast({}, ctxOf(scripted([...SHENG, 0, ...SHENG]).rng))
    const hi = qian.cast({}, ctxOf(scripted([...SHENG, 0.999, ...SHENG]).rng))
    expect(lo.lot).toBe(1)
    expect(hi.lot).toBe(100)
  })

  it('重抽超過 50 輪就丟錯', () => {
    let i = 0
    // 請示一擲聖筊後，其餘一律陰筊
    const rng: Rng = () => (i++ < 2 ? [0.1, 0.9][i - 1] : 0.9)
    expect(() => qian.cast({}, ctxOf(rng))).toThrow('50')
  })

  it('固定 seed 可重現，且 ask / draws 最後一筆必為聖筊、lot 落在 1..100', () => {
    for (let k = 0; k < 200; k++) {
      const seed = `qian-test-${k}`
      const a = qian.cast({}, ctxOf(createRng(seed)))
      const b = qian.cast({}, ctxOf(createRng(seed)))
      expect(a).toEqual(b)
      expect(a.ask.at(-1)).toBe('聖筊')
      expect(a.draws.at(-1)?.confirm).toBe('聖筊')
      expect(a.lot).toBe(a.draws.at(-1)?.lot)
      expect(a.lot).toBeGreaterThanOrEqual(1)
      expect(a.lot).toBeLessThanOrEqual(100)
      // 除了最後一筆，ask / draws 都不是聖筊
      expect(a.ask.slice(0, -1).every((x) => x !== '聖筊')).toBe(true)
      expect(a.draws.slice(0, -1).every((d) => d.confirm !== '聖筊')).toBe(true)
    }
  })
})

describe('annotate', () => {
  it('每首籤的 Fact：id 格式、同盤唯一、statement 為資料檔原文', () => {
    for (let n = 1; n <= 100; n++) {
      const facts = qian.annotate({ ask: ['聖筊'], draws: [{ lot: n, confirm: '聖筊' }], lot: n }, focus)
      const data = lotByNumber(n)!
      const ids = facts.map((f) => f.id)
      expect(new Set(ids).size).toBe(ids.length)
      for (const f of facts) {
        expect(f.id).toMatch(new RegExp(`^qian\\.lot\\.${n}\\.(poem|explanation|story)$`))
        expect(f.topics).toEqual(['事業'])
      }
      const byId = Object.fromEntries(facts.map((f) => [f.id, f]))
      expect(byId[`qian.lot.${n}.poem`].statement).toBe(data.poem.join('，'))
      expect(byId[`qian.lot.${n}.poem`].source).toBe(`觀音一百籤·第${n}籤·籤詩`)
      if (data.explanation) {
        expect(byId[`qian.lot.${n}.explanation`].statement).toBe(data.explanation)
        expect(byId[`qian.lot.${n}.explanation`].source).toBe(`觀音一百籤·第${n}籤·解曰`)
      } else {
        expect(byId[`qian.lot.${n}.explanation`]).toBeUndefined()
      }
      if (data.story) expect(byId[`qian.lot.${n}.story`].statement).toBe(data.story)
      else expect(byId[`qian.lot.${n}.story`]).toBeUndefined()
    }
  })

  it('polarity 依等級字首：上→吉、中→平、下→凶', () => {
    const polarityOf = (n: number) =>
      qian.annotate({ ask: ['聖筊'], draws: [{ lot: n, confirm: '聖筊' }], lot: n }, focus)[0].polarity
    expect(polarityOf(1)).toBe('吉') // 上籤
    expect(polarityOf(5)).toBe('平') // 中籤
    expect(polarityOf(3)).toBe('凶') // 下籤
    expect(polarityOf(2)).toBe('凶') // 下籤（中籤）→ 取字首
  })
})

describe('qian engine：逐步 API', () => {
  it('throwBei 與 drawLot 各自吃對應的 rng', () => {
    expect(throwBei(scripted(SHENG).rng)).toBe('聖筊')
    expect(throwBei(scripted(XIAO).rng)).toBe('笑筊')
    expect(throwBei(scripted(YIN).rng)).toBe('陰筊')
    expect(drawLot(scripted([LOT_AT(37)]).rng)).toBe(37)
  })

  it('chartFromRitual 組盤並驗證聖筊', () => {
    const chart = chartFromRitual(['陰筊', '聖筊'], [{ lot: 5, confirm: '笑筊' }, { lot: 9, confirm: '聖筊' }])
    expect(chart.lot).toBe(9)
    expect(() => chartFromRitual(['陰筊'], [{ lot: 9, confirm: '聖筊' }])).toThrow()
    expect(() => chartFromRitual(['聖筊'], [{ lot: 9, confirm: '笑筊' }])).toThrow()
    expect(() => chartFromRitual(['聖筊'], [])).toThrow()
  })
})
