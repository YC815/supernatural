import { describe, expect, it } from 'vitest'
import type { BirthInput, CastContext, Focus } from '@/core/types'
import { celtictree } from './index'

// 樹月日期對照公開的 Graves 十三月樹曆表（如 Wikipedia「Celtic tree calendar」所列）：
//   Birch 12/24–1/20、Rowan 1/21–2/17、Ash 2/18–3/17、Alder 3/18–4/14、Willow 4/15–5/12、
//   Hawthorn 5/13–6/9、Oak 6/10–7/7、Holly 7/8–8/4、Hazel 8/5–9/1、Vine 9/2–9/29、
//   Ivy 9/30–10/27、Reed 10/28–11/24、Elder 11/25–12/22；12/23 無樹日。
const ctx: CastContext = {
  rng: () => {
    throw new Error('celtictree 不該用 rng')
  },
  get now(): Date {
    throw new Error('celtictree 不該用 now')
  },
}

function birth(localCivil: string): BirthInput {
  return {
    instant: '2000-01-01T00:00:00Z',
    localCivil,
    trueSolar: localCivil,
    timeKnown: true,
    latitude: 25,
    longitude: 121.5,
    timezone: 'Asia/Taipei',
    gender: 'male',
  }
}

const focus: Focus = { topic: '事業', timeframe: '不限' }
const at = (d: string) => celtictree.cast(birth(`${d}T12:00`), ctx)

describe('cast：月份區間', () => {
  const cases: [string, string][] = [
    ['2001-12-24', 'birch'], ['2002-01-20', 'birch'], ['2002-01-21', 'rowan'], ['2002-02-17', 'rowan'],
    ['2002-02-18', 'ash'], ['2002-03-17', 'ash'], ['2002-03-18', 'alder'], ['2002-04-14', 'alder'],
    ['2002-04-15', 'willow'], ['2002-05-12', 'willow'], ['2002-05-13', 'hawthorn'], ['2002-06-09', 'hawthorn'],
    ['2002-06-10', 'oak'], ['2002-07-07', 'oak'], ['2002-07-08', 'holly'], ['2002-08-04', 'holly'],
    ['2002-08-05', 'hazel'], ['2002-09-01', 'hazel'], ['2002-09-02', 'vine'], ['2002-09-29', 'vine'],
    ['2002-09-30', 'ivy'], ['2002-10-27', 'ivy'], ['2002-10-28', 'reed'], ['2002-11-24', 'reed'],
    ['2002-11-25', 'elder'], ['2002-12-22', 'elder'], ['2002-12-23', 'yule'],
  ]
  for (const [d, id] of cases) {
    it(`${d} → ${id}`, () => expect(at(d).monthId).toBe(id))
  }

  it('閏日 2/29 歸梣樹', () => {
    expect(at('2024-02-29').monthId).toBe('ash')
  })
})

describe('cast：月內第幾天', () => {
  it('月初為 1、月末為 28', () => {
    expect(at('2002-01-21').dayInMonth).toBe(1)
    expect(at('2002-02-17').dayInMonth).toBe(28)
    expect(at('2002-06-10').dayInMonth).toBe(1)
    expect(at('2002-07-07').dayInMonth).toBe(28)
  })

  it('樺樹跨年：12/24 = 1、12/31 = 8、1/1 = 9、1/20 = 28', () => {
    expect(at('2001-12-24').dayInMonth).toBe(1)
    expect(at('2001-12-31').dayInMonth).toBe(8)
    expect(at('2002-01-01').dayInMonth).toBe(9)
    expect(at('2002-01-20').dayInMonth).toBe(28)
  })

  it('閏年的梣樹月多一天：2/29 = 12，3/17 = 29；平年 3/17 = 28', () => {
    expect(at('2024-02-29').dayInMonth).toBe(12)
    expect(at('2024-03-17').dayInMonth).toBe(29)
    expect(at('2023-03-17').dayInMonth).toBe(28)
  })

  it('無樹日 = 1', () => {
    expect(at('2002-12-23').dayInMonth).toBe(1)
  })
})

describe('cast：輸入檢查', () => {
  it('日期格式錯、不存在日期拋錯', () => {
    expect(() => celtictree.cast(birth('90-5-17T00:00'), ctx)).toThrow('日期格式')
    expect(() => celtictree.cast(birth('2023-02-29T00:00'), ctx)).toThrow('不存在')
  })

  it('不看時辰；同樣輸入結果相同', () => {
    expect(celtictree.cast(birth('1990-05-17T00:00'), ctx)).toEqual(celtictree.cast(birth('1990-05-17T23:59'), ctx))
  })
})

describe('annotate', () => {
  it('1990-05-17 → 山楂（Hawthorn）', () => {
    const facts = celtictree.annotate(at('1990-05-17'), focus)
    expect(facts).toHaveLength(1)
    expect(facts[0].id).toBe('celtictree.tree.hawthorn')
    expect(facts[0].statement).toContain('Huath')
    expect(facts[0].source).toContain('llm')
    expect(facts[0].topics).toEqual(['事業'])
  })

  it('無樹日也有 Fact', () => {
    const f = celtictree.annotate(at('2002-12-23'), focus)
    expect(f.map((x) => x.id)).toEqual(['celtictree.tree.yule'])
  })

  it('school 註明來源與意涵性質', () => {
    expect(celtictree.school.calendar).toContain('Graves')
    expect(celtictree.school.interpretation).toContain('llm')
  })
})
