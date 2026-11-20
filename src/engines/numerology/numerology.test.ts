import { describe, expect, it } from 'vitest'
import type { BirthInput, CastContext, Focus } from '@/core/types'
import { numberText } from '@/data/numerology'
import { numerology } from './index'

// 生命靈數＝年月日所有數字相加再反覆化簡；生日數＝日的數字化簡。以下皆手算，算式寫在各案例旁。
// 數字加總為通行的 Pythagorean 生日數字法；本資料來源（Balliett 1905）有 11、22 條目，故保留主數；含義只對應出生數（birth path），所以只有生命靈數出 Fact。
// rng 與 now 一用就丟錯，確保 engine 不碰它們。
const ctx: CastContext = {
  rng: () => {
    throw new Error('numerology 不該用 rng')
  },
  get now(): Date {
    throw new Error('numerology 不該用 now')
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

describe('cast', () => {
  const cases: { date: string; steps: number[]; lifePath: number; birthday: number; note: string }[] = [
    // 1+9+9+0+0+5+1+7=32 → 3+2=5；日 17 → 1+7=8
    { date: '1990-05-17', steps: [32, 5], lifePath: 5, birthday: 8, note: '化簡一次' },
    // 2+0+0+0+0+1+0+1=4 已是個位數；日 01 → 1
    { date: '2000-01-01', steps: [4], lifePath: 4, birthday: 1, note: '總和即個位數' },
    // 1+9+8+5+1+2+2+9=37 → 3+7=10 → 1+0=1；日 29 → 2+9=11，保留主數 11
    { date: '1985-12-29', steps: [37, 10, 1], lifePath: 1, birthday: 11, note: '化簡兩次；生日數為 11' },
    // 2+0+0+0+0+3+0+6=11，保留主數；日 06 → 6
    { date: '2000-03-06', steps: [11], lifePath: 11, birthday: 6, note: '總和為 11，保留主數' },
    // 1+9+8+0+0+3+0+1=22，保留主數；日 01 → 1
    { date: '1980-03-01', steps: [22], lifePath: 22, birthday: 1, note: '總和為 22，保留主數' },
    // 2+0+0+7+0+9+0+5=23 → 2+3=5；日 05 → 5，兩數相同
    { date: '2007-09-05', steps: [23, 5], lifePath: 5, birthday: 5, note: '生命靈數與生日數相同' },
    // 1+9+9+9+1+2+3+1=35 → 3+5=8；日 31 → 3+1=4
    { date: '1999-12-31', steps: [35, 8], lifePath: 8, birthday: 4, note: '年末' },
    // 2+0+0+1+0+2+2+2=9；日 22，保留主數
    { date: '2001-02-22', steps: [9], lifePath: 9, birthday: 22, note: '生日數為 22' },
  ]

  for (const c of cases) {
    it(`${c.date}（${c.note}）`, () => {
      const chart = numerology.cast(birth(`${c.date}T08:30`), ctx)
      expect(chart).toEqual({ date: c.date, steps: c.steps, lifePath: c.lifePath, birthday: c.birthday })
    })
  }

  it('只看日期部分：時間不同結果相同', () => {
    expect(numerology.cast(birth('1990-05-17T00:00'), ctx)).toEqual(numerology.cast(birth('1990-05-17T23:59'), ctx))
  })

  it('日期格式不符就丟錯', () => {
    expect(() => numerology.cast(birth('90-5-17T08:30'), ctx)).toThrow()
  })

  it('生命靈數落在 1–9 或 11、22；生日數同', () => {
    const ok = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22])
    for (const d of ['1900-01-01', '1999-09-29', '2026-11-20', '2099-12-31', '1985-12-29']) {
      const c = numerology.cast(birth(`${d}T00:00`), ctx)
      expect(ok.has(c.lifePath), d).toBe(true)
      expect(ok.has(c.birthday), d).toBe(true)
    }
  })
})

describe('annotate', () => {
  it('只出 lifepath 一筆，statement 等於資料原文；生日數不出 Fact', () => {
    const chart = numerology.cast(birth('1990-05-17T08:30'), ctx) // lifePath 5、birthday 8
    const facts = numerology.annotate(chart, focus)
    expect(facts.map((f) => f.id)).toEqual(['numerology.lifepath.5'])
    expect(facts[0].statement).toBe(numberText(5).text)
    expect(facts[0].polarity).toBeNull()
    expect(facts[0].topics).toEqual(['事業'])
    expect(facts[0].source).toBe(
      'L. Dow Balliett《How to Attain Success Through the Strength of Vibration》·Numbers in Detail·5',
    )
  })

  it('主數 11、22 取各自的條目', () => {
    const f11 = numerology.annotate(numerology.cast(birth('2000-03-06T00:00'), ctx), focus)
    expect(f11.map((f) => f.id)).toEqual(['numerology.lifepath.11'])
    expect(f11[0].statement).toBe(numberText(11).text)
    const f22 = numerology.annotate(numerology.cast(birth('1980-03-01T00:00'), ctx), focus)
    expect(f22.map((f) => f.id)).toEqual(['numerology.lifepath.22'])
  })
})

describe('引擎設定', () => {
  it('id、kind、version、school', () => {
    expect(numerology.id).toBe('numerology')
    expect(numerology.kind).toBe('natal')
    expect(numerology.version).toBe('1.0.0')
    expect(numerology.school).toEqual({
      system: 'Pythagorean 生日數字加總，以生命靈數（birth path）為斷語依據',
      source: 'L. Dow Balliett《How to Attain Success Through the Strength of Vibration》',
      masterNumbers: '保留 11、22',
    })
  })
})
