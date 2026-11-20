import { describe, expect, it } from 'vitest'
import { createRng } from '@/core/rng'
import type { Focus, QuestionInput, Rng } from '@/core/types'
import { LINGQI_HEXAGRAMS } from '@/data/lingqi'
import { chartFromPieces, lingqi, throwPieces } from './index'

/** 卦象對照來源：維基文庫《靈棋經》https://zh.wikisource.org/wiki/靈棋經 的卦序與標題（一上一中一下＝第 1 卦 大通卦…）。 */
const focus: Focus = { topic: '事業', timeframe: '不限' }
const input: QuestionInput = {
  text: '測試', topic: '事業', timeframe: '不限', askedAt: '2026-01-01T00:00:00Z',
  latitude: 25, longitude: 121.5, timezone: 'Asia/Taipei',
}
const ctxOf = (rng: Rng) => ({ rng, now: new Date('2026-01-01T00:00:00Z') })

/** 由三組字面數組出 12 枚棋子。 */
const piecesOf = (up: number, mid: number, down: number) =>
  [up, mid, down].flatMap((n) => [0, 1, 2, 3].map((i) => i < n))

/** createRng("lingqi-seed-1") 擲出的卦序（回歸值，非外部來源）。 */
const EXPECTED_SEED1 = 11

describe('lingqi 基本資料', () => {
  it('id、kind、version', () => {
    expect(lingqi.id).toBe('lingqi')
    expect(lingqi.kind).toBe('divination')
    expect(lingqi.version).toBe('1.0.0')
  })
})

describe('卦象編碼', () => {
  it('125 種組合各對到唯一一卦，且卦序與資料一致', () => {
    const seen = new Set<number>()
    for (let u = 0; u <= 4; u++)
      for (let m = 0; m <= 4; m++)
        for (let d = 0; d <= 4; d++) {
          const chart = chartFromPieces(piecesOf(u, m, d))
          expect(chart.counts).toEqual({ up: u, mid: m, down: d })
          expect(LINGQI_HEXAGRAMS[chart.number - 1].name).toBe(chart.name)
          seen.add(chart.number)
        }
    expect(seen.size).toBe(125)
  })

  it('已知組合', () => {
    expect(chartFromPieces(piecesOf(1, 1, 1))).toMatchObject({ number: 1, name: '大通卦', key: '一上一中一下' })
    expect(chartFromPieces(piecesOf(4, 4, 4)).number).toBe(64)
    expect(chartFromPieces(piecesOf(4, 0, 4)).name).toBe('口舌卦')
    expect(chartFromPieces(piecesOf(0, 0, 0)).number).toBe(125)
  })

  it('棋子順序不影響同組內的數量，但跨組要分清上中下', () => {
    const a = chartFromPieces([false, true, false, true, ...piecesOf(0, 3, 0).slice(4)])
    expect(a.counts).toEqual({ up: 2, mid: 3, down: 0 })
  })

  it('不是 12 枚就丟錯', () => {
    expect(() => chartFromPieces([true, false])).toThrow()
  })
})

describe('擲棋', () => {
  it('rng < 0.5 為字面，且每枚只用一次 rng', () => {
    let calls = 0
    const rng: Rng = () => {
      calls++
      return calls % 2 === 1 ? 0.1 : 0.9
    }
    const pieces = throwPieces(rng)
    expect(calls).toBe(12)
    expect(pieces).toEqual(Array.from({ length: 12 }, (_, i) => i % 2 === 0))
  })

  it('同 seed 同卦，且 chart 完整可重現', () => {
    const a = lingqi.cast(input, ctxOf(createRng('lingqi-seed-1')))
    const b = lingqi.cast(input, ctxOf(createRng('lingqi-seed-1')))
    expect(a).toEqual(b)
    expect(a.pieces).toHaveLength(12)
  })

  it('固定 seed 的卦象固定（回歸）', () => {
    const chart = lingqi.cast(input, ctxOf(createRng('lingqi-seed-1')))
    expect(chart.number).toBe(chartFromPieces(chart.pieces).number)
    expect(chart.number).toBe(EXPECTED_SEED1)
  })

  it('不同 seed 能擲出不同卦', () => {
    const numbers = new Set(
      Array.from({ length: 40 }, (_, i) => lingqi.cast(input, ctxOf(createRng(`s${i}`))).number),
    )
    expect(numbers.size).toBeGreaterThan(5)
  })
})

describe('annotate', () => {
  it('回傳象曰與詩曰，id 格式 lingqi.gua.<卦序>.<種類>，並帶出處', () => {
    const facts = lingqi.annotate(chartFromPieces(piecesOf(1, 1, 1)), focus)
    expect(facts.map((f) => f.id)).toEqual(['lingqi.gua.1.xiang', 'lingqi.gua.1.shi'])
    expect(facts[0].statement).toContain('從小至大')
    expect(facts[0].source).toBe('靈棋經·大通卦（升騰之象）·象曰')
    expect(facts.every((f) => f.topics[0] === '事業')).toBe(true)
  })

  it('有「又」詩的卦多一條 shi2；id 同盤唯一', () => {
    // 二上三下＝第 103 卦習坎卦，來源有「又：」第二首
    const facts = lingqi.annotate(chartFromPieces(piecesOf(2, 0, 3)), focus)
    expect(facts.map((f) => f.id)).toEqual(['lingqi.gua.103.xiang', 'lingqi.gua.103.shi', 'lingqi.gua.103.shi2'])
    expect(facts[0].source).toContain('習坎卦')
    expect(new Set(facts.map((f) => f.id)).size).toBe(facts.length)
  })

  it('125 卦都能 annotate', () => {
    for (const h of LINGQI_HEXAGRAMS) {
      const facts = lingqi.annotate(chartFromPieces(piecesOf(h.up, h.mid, h.down)), focus)
      expect(facts.length).toBeGreaterThanOrEqual(2)
    }
  })
})
