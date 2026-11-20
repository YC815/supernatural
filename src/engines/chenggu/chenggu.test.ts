import { describe, expect, it } from 'vitest'
import type { BirthInput, CastContext, Focus } from '@/core/types'
import { chenggu, weightLabel } from './index'

/**
 * 對照來源：
 * [骨重表] 華易網 https://m.k366.com/gj/chenggu.htm 年表；池畔閒坐 https://chpxz.com/?post=636 月日時表與範例
 *   （範例：甲子年正月初一子時 = 1.2+0.6+0.5+1.6 = 三兩九錢）。
 * [農曆] 香港天文台公曆農曆日期對照（https://www.hko.gov.hk/tc/gts/time/conversion1_text.htm）：
 *   2000-01-01 = 己卯年十一月廿五；1984-02-02 = 甲子年正月初一；2024-02-10 = 甲辰年正月初一。
 * [閏月] 2023 閏二月（HKO）：閏二月初一 = 2023-03-22，故閏二月十五 = 04-05、十六 = 04-06。
 */

const ctx: CastContext = {
  rng: () => {
    throw new Error('稱骨不得使用 rng')
  },
  now: new Date(0),
}
const focus: Focus = { topic: '事業', timeframe: '不限' }

function input(trueSolar: string, timeKnown = true): BirthInput {
  return {
    instant: '2000-01-01T00:00:00Z',
    localCivil: trueSolar,
    trueSolar,
    timeKnown,
    latitude: 25,
    longitude: 121.5,
    timezone: 'Asia/Taipei',
    gender: 'male',
  }
}
const cast = (s: string, known = true) => chenggu.cast(input(s, known), ctx)

describe('weightLabel', () => {
  it('錢數轉兩錢', () => {
    expect(weightLabel(21)).toBe('二兩一錢')
    expect(weightLabel(30)).toBe('三兩')
    expect(weightLabel(72)).toBe('七兩二錢')
  })
})

describe('稱骨排盤', () => {
  /** 範例：1984 甲子年春節（1984-02-02）初一子時：1.2+0.6+0.5+1.6 = 三兩九錢。 */
  it('甲子年正月初一子時 = 三兩九錢（來源範例）', () => {
    // 1984-02-02 為甲子年正月初一（香港天文台）；子時取 00:30
    const c = cast('1984-02-02T00:30')
    expect(c.lunar).toEqual({ yearGanZhi: '甲子', month: 1, leap: false, day: 1 })
    expect(c.weights).toEqual({ year: 12, month: 6, day: 5, hour: 16 })
    expect(c.total).toBe(39)
    expect(c.label).toBe('三兩九錢')
  })

  /** 2000-01-01 = 己卯年十一月廿五（HKO）：己卯 19 + 十一月 9 + 廿五 15；午時 10 → 53 */
  it('2000-01-01 12:00（己卯年十一月廿五午時）= 五兩三錢', () => {
    const c = cast('2000-01-01T12:00')
    expect(c.lunar).toMatchObject({ yearGanZhi: '己卯', month: 11, day: 25 })
    expect(c.hourZhi).toBe('午')
    expect(c.total).toBe(19 + 9 + 15 + 10)
    expect(c.label).toBe('五兩三錢')
  })

  /** 農曆年換年在正月初一，不是立春：2024-02-04 立春，但農曆仍是癸卯年。2024-02-10 才是甲辰年。 */
  it('以正月初一換年，立春前後不影響年', () => {
    expect(cast('2024-02-03T12:00').lunar.yearGanZhi).toBe('癸卯')
    expect(cast('2024-02-05T12:00').lunar.yearGanZhi).toBe('癸卯') // 立春後、春節前
    expect(cast('2024-02-09T12:00').lunar.yearGanZhi).toBe('癸卯') // 除夕
    expect(cast('2024-02-10T12:00').lunar.yearGanZhi).toBe('甲辰')
  })

  it('晚子時（23:00 起）算次日：農曆日與日骨重進位', () => {
    const a = cast('2000-01-01T22:30') // 十一月廿五亥時
    const b = cast('2000-01-01T23:30') // 次日十一月廿六子時
    expect(a.lunar.day).toBe(25)
    expect(a.hourZhi).toBe('亥')
    expect(b.lunar.day).toBe(26)
    expect(b.hourZhi).toBe('子')
    expect(b.weights.hour).toBe(16)
  })

  it('時辰邊界：01:00 起丑時、00:59 仍是子時', () => {
    expect(cast('2000-01-01T00:59').hourZhi).toBe('子')
    expect(cast('2000-01-01T01:00').hourZhi).toBe('丑')
    expect(cast('2000-01-01T10:59').hourZhi).toBe('巳')
    expect(cast('2000-01-01T11:00').hourZhi).toBe('午')
  })

  it('閏月：十五日以前算本月，十六日起算下月（2023 閏二月）', () => {
    // 閏二月初一 = 2023-03-22；閏二月十五 = 2023-04-05；閏二月十六 = 2023-04-06
    const early = cast('2023-04-05T12:00')
    expect(early.lunar).toMatchObject({ month: 2, leap: true, day: 15 })
    expect(early.weightMonth).toBe(2)
    const late = cast('2023-04-06T12:00')
    expect(late.lunar).toMatchObject({ month: 2, leap: true, day: 16 })
    expect(late.weightMonth).toBe(3)
  })
})

describe('時辰不詳', () => {
  it('只算年月日，不輸出歌訣', () => {
    const c = cast('2000-01-01T12:00', false)
    expect(c.timeKnown).toBe(false)
    expect(c.hourZhi).toBeNull()
    expect(c.weights.hour).toBeNull()
    expect(c.total).toBeNull()
    expect(c.label).toBeNull()
    expect(c.range).toEqual({ min: 19 + 9 + 15 + 6, max: 19 + 9 + 15 + 16 })
    expect(chenggu.annotate(c, focus)).toEqual([])
  })

  it('時辰不詳不做晚子時進位', () => {
    expect(cast('2000-01-01T23:30', false).lunar.day).toBe(25)
  })
})

describe('annotate', () => {
  it('輸出對應骨重的歌訣', () => {
    const facts = chenggu.annotate(cast('1984-02-02T00:30'), focus)
    expect(facts).toHaveLength(1)
    expect(facts[0].id).toBe('chenggu.weight.39')
    expect(facts[0].statement).toContain('獨自成家福不輕')
    expect(facts[0].source).toContain('三兩九錢')
    expect(facts[0].topics).toEqual(['事業'])
  })

  it('同樣輸入結果完全相同', () => {
    expect(cast('1995-08-17T14:20')).toEqual(cast('1995-08-17T14:20'))
  })

  it('抽樣範圍：所有排得出的總骨重都有歌訣', () => {
    for (let y = 1930; y <= 2020; y += 7) {
      for (const hh of ['00:10', '06:00', '12:00', '18:30', '23:40']) {
        const c = cast(`${y}-0${(y % 9) + 1}-1${y % 10}T${hh}`)
        expect(chenggu.annotate(c, focus)).toHaveLength(1)
      }
    }
  })
})
