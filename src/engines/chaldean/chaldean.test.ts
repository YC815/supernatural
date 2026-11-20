import { describe, expect, it } from 'vitest'
import type { BirthInput, CastContext, Focus } from '@/core/types'
import { chaldean, reduceNumber } from './index'

// 字母數值對照 Cheiro《Cheiro's Book of Numbers》(1926) 書中算例（Internet Archive OCR 全文）：
//   Lloyd=18→9、Baldwin=22→4、Melba=15→6、Napoleon=41→5、Napoleon I=42→6、Dame=14→5。
// rng 與 now 一用就丟錯，確保 engine 不碰它們。
const ctx: CastContext = {
  rng: () => {
    throw new Error('chaldean 不該用 rng')
  },
  get now(): Date {
    throw new Error('chaldean 不該用 now')
  },
}

function birth(localCivil: string, fullName?: string): BirthInput {
  return {
    instant: '2000-01-01T00:00:00Z',
    localCivil,
    trueSolar: localCivil,
    timeKnown: true,
    latitude: 25,
    longitude: 121.5,
    timezone: 'Asia/Taipei',
    gender: 'male',
    ...(fullName === undefined ? {} : { fullName }),
  }
}

const focus: Focus = { topic: '事業', timeframe: '不限' }
const nameOf = (n: string) => chaldean.cast(birth('2000-01-01T00:00', n), ctx).name!

describe('reduceNumber', () => {
  it('單位數：沒有複合數', () => {
    expect(reduceNumber(7)).toEqual({ compound: null, single: 7, steps: [7] })
  })
  it('10–52 為複合數，再化到單數', () => {
    expect(reduceNumber(41)).toEqual({ compound: 41, single: 5, steps: [41, 5] })
    expect(reduceNumber(52)).toMatchObject({ compound: 52, single: 7 })
    expect(reduceNumber(10)).toMatchObject({ compound: 10, single: 1 })
  })
  it('超過 52 先各位數相加', () => {
    // 63 → 6+3=9
    expect(reduceNumber(63)).toEqual({ compound: null, single: 9, steps: [63, 9] })
    // 58 → 5+8=13（複合）→ 4
    expect(reduceNumber(58)).toEqual({ compound: 13, single: 4, steps: [58, 13, 4] })
  })
  it('不保留主數：11 是複合數、化到 2', () => {
    expect(reduceNumber(11)).toMatchObject({ compound: 11, single: 2 })
  })
})

describe('姓名數（書中算例）', () => {
  const cases: [string, number, number | null, number][] = [
    ['Lloyd', 18, 18, 9],
    ['Baldwin', 22, 22, 4],
    ['Melba', 15, 15, 6],
    ['Napoleon', 41, 41, 5],
    ['Dame', 14, 14, 5],
  ]
  for (const [name, total, compound, single] of cases) {
    it(`${name} = ${total} → ${single}`, () => {
      const n = nameOf(name)
      expect(n.total).toBe(total)
      expect(n.compound).toBe(compound)
      expect(n.single).toBe(single)
    })
  }

  it('Napoleon I：加上 I（1）= 42 → 6', () => {
    expect(nameOf('Napoleon I')).toMatchObject({ total: 42, compound: 42, single: 6 })
  })

  it('全名合計並逐字記錄；大小寫、標點、音標不影響', () => {
    const n = nameOf("José O'Brien-Lee")
    // JOSE = 1+7+3+5=16；O = 7；BRIEN = 2+2+1+5+5=15；LEE = 3+5+5=13（撇號、連字號當分詞）
    expect(n.words).toEqual([
      { word: 'JOSE', total: 16 },
      { word: 'O', total: 7 },
      { word: 'BRIEN', total: 15 },
      { word: 'LEE', total: 13 },
    ])
    expect(n.total).toBe(51)
    expect(n.compound).toBe(51)
    expect(n.single).toBe(6)
  })
})

describe('cast', () => {
  it('沒有 fullName 拋清楚的錯（與 name engine 同慣例）', () => {
    expect(() => chaldean.cast(birth('1990-05-17T10:00'), ctx)).toThrow('沒有填姓名')
    expect(() => chaldean.cast(birth('1990-05-17T10:00', '  '), ctx)).toThrow('沒有填姓名')
  })

  it('日期格式錯拋錯', () => {
    expect(() => chaldean.cast(birth('90-5-17', 'Ann'), ctx)).toThrow('日期格式')
  })

  it('生日數：1990-05-17 日 17 → 1+7=8；日 28 → 10 → 1', () => {
    const c = chaldean.cast(birth('1990-05-17T10:00', 'Ann'), ctx)
    expect(c.birthday).toMatchObject({ day: 17, compound: 17, single: 8 })
    // Cheiro：1、10、19、28 日皆為 1
    for (const d of ['01', '10', '19', '28']) {
      expect(chaldean.cast(birth(`1990-05-${d}T10:00`, 'Ann'), ctx).birthday.single).toBe(1)
    }
    const first = chaldean.cast(birth('1990-05-01T10:00', 'Ann'), ctx)
    expect(first.birthday.compound).toBeNull()
  })

  it('純中文姓名：標記不適用，不拋錯', () => {
    const c = chaldean.cast(birth('1990-05-17T10:00', '陳友駿'), ctx)
    expect(c.nameApplicable).toBe(false)
    expect(c.name).toBeNull()
  })

  it('中英混合姓名：只算拉丁字母', () => {
    const c = chaldean.cast(birth('1990-05-17T10:00', '陳 Dame'), ctx)
    expect(c.nameApplicable).toBe(true)
    expect(c.name?.total).toBe(14)
  })

  it('同樣輸入結果相同', () => {
    const i = birth('1990-05-17T10:00', 'Nellie Melba')
    expect(chaldean.cast(i, ctx)).toEqual(chaldean.cast(i, ctx))
  })
})

describe('annotate', () => {
  it('Dame：生日 1990-05-17 → 生日單數 8、複合 17；姓名複合 14、單數 5', () => {
    const chart = chaldean.cast(birth('1990-05-17T10:00', 'Dame'), ctx)
    const facts = chaldean.annotate(chart, focus)
    expect(facts.map((f) => f.id)).toEqual([
      'chaldean.birth.single.8',
      'chaldean.birth.compound.17',
      'chaldean.name.compound.14',
      'chaldean.name.single.5',
    ])
    for (const f of facts) {
      expect(f.statement.length).toBeGreaterThan(20)
      expect(f.source).toContain("Cheiro's Book of Numbers")
      expect(f.topics).toEqual(['事業'])
    }
    expect(new Set(facts.map((f) => f.id)).size).toBe(facts.length)
  })

  it('複合數書中標同義者，來源註明（34 同 25）', () => {
    // 直接改 chart 的複合數，驗證來源標註
    const chart = chaldean.cast(birth('1990-05-17T10:00', 'Dame'), ctx)
    chart.name!.compound = 34
    const f = chaldean.annotate(chart, focus).find((x) => x.id === 'chaldean.name.compound.34')!
    expect(f.source).toContain('與 25 同義')
  })

  it('姓名不適用：只出生日數斷語', () => {
    const chart = chaldean.cast(birth('1990-05-17T10:00', '陳友駿'), ctx)
    expect(chaldean.annotate(chart, focus).map((f) => f.id)).toEqual([
      'chaldean.birth.single.8',
      'chaldean.birth.compound.17',
    ])
  })
})
