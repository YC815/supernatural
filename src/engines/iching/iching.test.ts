import { describe, expect, it } from 'vitest'
import { createRng } from '@/core/rng'
import { hexagramByLines, type YinYang } from '@/data/iching'
import { iching, type Coin, type IchingChart, type LineValue } from './index'
import { selectTexts, type TextRef } from './select'

/**
 * 測試對照來源：
 * - 朱熹《易學啟蒙·考變占》變爻規則
 * - 卦序對照通行本《周易》（文王卦序）
 */

type Rng = () => number

function makeRng(values: number[]): Rng {
  let i = 0
  return () => {
    const v = values[i++]
    if (v === undefined) throw new Error('假 rng 呼叫次數超出預期')
    return v
  }
}

function cycleRng(values: number[]): Rng {
  let i = 0
  return () => {
    const v = values[i % values.length]
    i++
    return v
  }
}

function makeChart(lines: LineValue[]): IchingChart {
  const primaryLines = lines.map((line) =>
    line === 7 || line === 9 ? 1 : 0,
  ) as [YinYang, YinYang, YinYang, YinYang, YinYang, YinYang]

  const changing = lines
    .map((line, idx) => (line === 6 || line === 9 ? idx + 1 : -1))
    .filter((pos) => pos !== -1)

  const relatingLines = primaryLines.map((yinYang, idx) => {
    const line = lines[idx]
    if (line === 6) return 1
    if (line === 9) return 0
    return yinYang
  }) as [YinYang, YinYang, YinYang, YinYang, YinYang, YinYang]

  const primary = hexagramByLines(primaryLines)
  const relating = changing.length > 0 ? hexagramByLines(relatingLines) : null

  return {
    tosses: Array.from({ length: 6 }, () => [2, 2, 2] as [Coin, Coin, Coin]),
    lines: lines as [LineValue, LineValue, LineValue, LineValue, LineValue, LineValue],
    primary: { number: primary.number, name: primary.name },
    changing,
    relating: relating ? { number: relating.number, name: relating.name } : null,
  }
}

describe('iching.cast', () => {
  it('同一個 seed 兩次結果相同', () => {
    const a = iching.cast({}, { rng: createRng('固定seed'), now: new Date() })
    const b = iching.cast({}, { rng: createRng('固定seed'), now: new Date() })
    expect(a).toEqual(b)
  })

  it('rng 剛好被呼叫 18 次', () => {
    let count = 0
    const rng = () => {
      count++
      return 0.5
    }
    iching.cast({}, { rng, now: new Date() })
    expect(count).toBe(18)
  })

  it('回傳的 lines 長度為 6，tosses 長度為 6', () => {
    const chart = iching.cast({}, { rng: createRng('固定seed'), now: new Date() })
    expect(chart.lines).toHaveLength(6)
    expect(chart.tosses).toHaveLength(6)
  })

  it('全老陽：本卦乾，六爻皆變，之卦坤', () => {
    const chart = iching.cast({}, { rng: makeRng(Array(18).fill(0.9)), now: new Date() })
    expect(chart.lines).toEqual([9, 9, 9, 9, 9, 9])
    expect(chart.primary).toEqual({ number: 1, name: '乾' })
    expect(chart.changing).toEqual([1, 2, 3, 4, 5, 6])
    expect(chart.relating).toEqual({ number: 2, name: '坤' })
  })

  it('全老陰：本卦坤，六爻皆變，之卦乾', () => {
    const chart = iching.cast({}, { rng: makeRng(Array(18).fill(0.1)), now: new Date() })
    expect(chart.lines).toEqual([6, 6, 6, 6, 6, 6])
    expect(chart.primary).toEqual({ number: 2, name: '坤' })
    expect(chart.changing).toEqual([1, 2, 3, 4, 5, 6])
    expect(chart.relating).toEqual({ number: 1, name: '乾' })
  })

  it('無變爻：本卦乾，之卦為 null', () => {
    // 每爻兩字一背：2+2+3=7
    const pattern = [0.1, 0.1, 0.9]
    const chart = iching.cast({}, { rng: cycleRng(pattern), now: new Date() })
    expect(chart.lines).toEqual([7, 7, 7, 7, 7, 7])
    expect(chart.primary).toEqual({ number: 1, name: '乾' })
    expect(chart.changing).toEqual([])
    expect(chart.relating).toBeNull()
  })

  it('混合案例：初爻老陽，其餘少陽，乾之姤', () => {
    // 初爻 9，其餘每爻 7
    const values: number[] = []
    values.push(0.9, 0.9, 0.9) // 初爻 9
    for (let i = 0; i < 5; i++) values.push(0.1, 0.1, 0.9) // 其餘 7
    const chart = iching.cast({}, { rng: makeRng(values), now: new Date() })
    expect(chart.lines).toEqual([9, 7, 7, 7, 7, 7])
    expect(chart.primary).toEqual({ number: 1, name: '乾' })
    expect(chart.changing).toEqual([1])
    expect(chart.relating).toEqual({ number: 44, name: '姤' })
  })

  it('三枚硬幣八種組合對應 6:7:8:9 次數為 1:3:3:1', () => {
    const combos: [number, number, number][] = [
      [0.1, 0.1, 0.1],
      [0.1, 0.1, 0.9],
      [0.1, 0.9, 0.1],
      [0.1, 0.9, 0.9],
      [0.9, 0.1, 0.1],
      [0.9, 0.1, 0.9],
      [0.9, 0.9, 0.1],
      [0.9, 0.9, 0.9],
    ]
    const freq = { 6: 0, 7: 0, 8: 0, 9: 0 }
    for (const combo of combos) {
      const chart = iching.cast({}, { rng: cycleRng(combo), now: new Date() })
      const line = chart.lines[0]
      freq[line]++
    }
    expect(freq).toEqual({ 6: 1, 7: 3, 8: 3, 9: 1 })
  })
})

describe('selectTexts', () => {
  function assertRefs(actual: TextRef[], expected: TextRef[]) {
    expect(actual).toEqual(expected)
  }

  it('0 變：本卦卦辭為主', () => {
    const chart = makeChart([7, 7, 7, 7, 7, 7])
    assertRefs(selectTexts(chart), [{ hexagram: '乾', kind: 'judgment', role: '主' }])
  })

  it('1 變：本卦該變爻爻辭為主', () => {
    const chart = makeChart([7, 7, 9, 7, 7, 7])
    assertRefs(selectTexts(chart), [{ hexagram: '乾', kind: 'yao', position: 3, role: '主' }])
  })

  it('2 變：本卦兩變爻，上爻為主，下爻為輔', () => {
    const chart = makeChart([7, 9, 7, 7, 9, 7])
    assertRefs(selectTexts(chart), [
      { hexagram: '乾', kind: 'yao', position: 5, role: '主' },
      { hexagram: '乾', kind: 'yao', position: 2, role: '輔' },
    ])
  })

  it('3 變：本卦卦辭為主，之卦卦辭為輔', () => {
    const chart = makeChart([9, 7, 9, 7, 9, 7])
    expect(chart.relating).toEqual({ number: 64, name: '未濟' })
    assertRefs(selectTexts(chart), [
      { hexagram: '乾', kind: 'judgment', role: '主' },
      { hexagram: '未濟', kind: 'judgment', role: '輔' },
    ])
  })

  it('4 變：之卦兩個不變爻，下爻為主，上爻為輔', () => {
    const chart = makeChart([9, 9, 9, 9, 7, 7])
    expect(chart.relating).toEqual({ number: 20, name: '觀' })
    assertRefs(selectTexts(chart), [
      { hexagram: '觀', kind: 'yao', position: 5, role: '主' },
      { hexagram: '觀', kind: 'yao', position: 6, role: '輔' },
    ])
  })

  it('5 變：之卦唯一不變爻的爻辭為主', () => {
    const chart = makeChart([9, 9, 9, 9, 9, 7])
    expect(chart.relating).toEqual({ number: 23, name: '剝' })
    assertRefs(selectTexts(chart), [{ hexagram: '剝', kind: 'yao', position: 6, role: '主' }])
  })

  it('6 變且本卦為乾：取用九為主', () => {
    const chart = makeChart([9, 9, 9, 9, 9, 9])
    assertRefs(selectTexts(chart), [{ hexagram: '乾', kind: 'yong', role: '主' }])
  })

  it('6 變且本卦為坤：取用六為主', () => {
    const chart = makeChart([6, 6, 6, 6, 6, 6])
    assertRefs(selectTexts(chart), [{ hexagram: '坤', kind: 'yong', role: '主' }])
  })

  it('6 變且本卦非乾坤：取之卦卦辭為主', () => {
    const chart = makeChart([9, 6, 9, 6, 9, 6])
    expect(chart.primary).toEqual({ number: 63, name: '既濟' })
    expect(chart.relating).toEqual({ number: 64, name: '未濟' })
    assertRefs(selectTexts(chart), [{ hexagram: '未濟', kind: 'judgment', role: '主' }])
  })
})

describe('iching.annotate', () => {
  const focus = { topic: '感情' as const, timeframe: '三個月' as const }

  it('回傳的 id 格式正確且同一盤內唯一', () => {
    const chart = makeChart([9, 7, 9, 7, 9, 7])
    const facts = iching.annotate(chart, focus)
    const ids = facts.map((f) => f.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) {
      expect(id).toMatch(/^iching\.hex\.[\u4e00-\u9fa5]+\.(judgment|yao\.\d|yong)$/)
    }
  })

  it('statement 與 source 取自資料檔對應欄位', () => {
    const chart = makeChart([7, 7, 9, 7, 7, 7])
    const facts = iching.annotate(chart, focus)
    expect(facts).toHaveLength(1)
    expect(facts[0].id).toBe('iching.hex.乾.yao.3')
    expect(facts[0].source).toBe('周易·乾卦·九三')
    expect(facts[0].statement).toBe(hexagramByLines([1, 1, 1, 1, 1, 1]).yao[2].text)
  })

  it('用九／用六的 id 與 source 正確', () => {
    const qian = makeChart([9, 9, 9, 9, 9, 9])
    const facts = iching.annotate(qian, focus)
    expect(facts[0].id).toBe('iching.hex.乾.yong')
    expect(facts[0].source).toBe('周易·乾卦·用九')

    const kun = makeChart([6, 6, 6, 6, 6, 6])
    const kunFacts = iching.annotate(kun, focus)
    expect(kunFacts[0].id).toBe('iching.hex.坤.yong')
    expect(kunFacts[0].source).toBe('周易·坤卦·用六')
  })

  it('每個 fact 的 polarity 為 null，topics 為 [focus.topic]', () => {
    const chart = makeChart([9, 7, 7, 7, 7, 7])
    const facts = iching.annotate(chart, focus)
    for (const fact of facts) {
      expect(fact.polarity).toBeNull()
      expect(fact.topics).toEqual([focus.topic])
    }
  })
})
