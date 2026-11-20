import { describe, expect, it } from 'vitest'
import type { BirthInput, CastContext, Focus } from '@/core/types'
import { GMT_CORRELATION, toJdn, tzolkin, tzolkinOf } from './index'

// 對照來源：GMT 584283 下的公認日期（Wikipedia「Maya calendar」「Mesoamerican Long Count calendar」、
// Smithsonian／Mesoamerican Long Count 轉換表）：
//   - 2012-12-21 = 長紀曆 13.0.0.0.0 = 4 Ajaw（JDN 2456283）
//   - 長紀曆 0.0.0.0.0 = 4 Ajaw，JDN 584283（公元前 3114-08-11 proleptic 格里曆）
//   - 1 Imix 為 260 日輪的第 1 日（Kin 1），4 Ajaw 為第 160 日
// 其餘日期以 JDN 差手算：Tzolk'in 週期 260 日，同日期相隔 260 的倍數則 Kin 相同。
const ctx: CastContext = {
  rng: () => {
    throw new Error('tzolkin 不該用 rng')
  },
  get now(): Date {
    throw new Error('tzolkin 不該用 now')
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
const at = (d: string) => tzolkin.cast(birth(`${d}T12:00`), ctx)

describe('toJdn', () => {
  it('2000-01-01 = JDN 2451545（天文常用 J2000 正午日，整日為 2451545）', () => {
    expect(toJdn(2000, 1, 1)).toBe(2451545)
  })
  it('2012-12-21 = JDN 2456283', () => {
    expect(toJdn(2012, 12, 21)).toBe(2456283)
  })
  it('GMT 常數 584283', () => {
    expect(GMT_CORRELATION).toBe(584283)
    expect(2456283 - GMT_CORRELATION).toBe(1_872_000) // 13.0.0.0.0 = 13×144000
  })
})

describe('tzolkinOf', () => {
  it('長紀曆日 0 = 4 Ajaw，Kin 160', () => {
    expect(tzolkinOf(0)).toEqual({ kin: 160, tone: 4, signIndex: 19 })
  })
  it('260 日一個輪迴', () => {
    expect(tzolkinOf(1_872_000)).toEqual(tzolkinOf(0))
    expect(tzolkinOf(-260)).toEqual(tzolkinOf(0))
  })
  it('Kin 1 = 1 Imix；Kin 260 = 13 Ajaw', () => {
    // 4 Ajaw(160) 往後 101 日 = Kin 261 → 回到 Kin 1
    expect(tzolkinOf(101)).toEqual({ kin: 1, tone: 1, signIndex: 0 })
    expect(tzolkinOf(100)).toEqual({ kin: 260, tone: 13, signIndex: 19 })
  })
})

describe('cast', () => {
  it('2012-12-21 = 4 Ajaw（13.0.0.0.0），Kin 160', () => {
    const c = at('2012-12-21')
    expect(c).toMatchObject({ jdn: 2456283, longCountDays: 1_872_000, kin: 160, tone: 4, label: '4 Ajaw' })
    expect(c.sign.name).toBe('Ajaw')
  })

  it('2012-12-22 = 5 Imix（4 Ajaw 的次日；Kin 161）', () => {
    // 長紀曆 13.0.0.0.1 = 5 Imix（Wikipedia：4 Ajaw 後接 5 Imix）
    expect(at('2012-12-22')).toMatchObject({ kin: 161, tone: 5, label: '5 Imix' })
  })

  it('相隔 260 日的倍數：Kin 相同', () => {
    // 2012-12-21 往後 260 日 = 2013-09-07（2013 非閏年：12/21→12/31 十日，再 1–8 月共 243 日，再 7 日）
    const a = toJdn(2012, 12, 21)
    expect(toJdn(2013, 9, 7) - a).toBe(260)
    expect(at('2013-09-07').kin).toBe(160)
  })

  it('1 日一格：連續日期 Kin 遞增並在 260 後回 1', () => {
    expect(at('2013-09-07').label).toBe('4 Ajaw')
    expect(at('2013-09-08').kin).toBe(161)
  })

  it('Kin 與 tone、sign 互相一致（任取一例）', () => {
    const c = at('1990-05-17')
    // 由 Kin 反推：kin ≡ tone (mod 13)、kin ≡ signIndex+1 (mod 20)
    expect(((c.kin - c.tone) % 13 + 13) % 13).toBe(0)
    expect(((c.kin - (c.sign.index + 1)) % 20 + 20) % 20).toBe(0)
  })

  it('日期格式錯、不存在的日期拋錯', () => {
    expect(() => tzolkin.cast(birth('90-5-17T00:00'), ctx)).toThrow('日期格式')
    expect(() => tzolkin.cast(birth('2023-02-29T00:00'), ctx)).toThrow('不存在')
  })

  it('不看時辰、不碰 now/rng；同樣輸入結果相同', () => {
    expect(tzolkin.cast(birth('1990-05-17T00:00'), ctx)).toEqual(tzolkin.cast(birth('1990-05-17T23:59'), ctx))
  })
})

describe('annotate', () => {
  it('出日名與調性兩條，id 可重現', () => {
    const facts = tzolkin.annotate(at('2012-12-21'), focus)
    expect(facts.map((f) => f.id)).toEqual(['tzolkin.sign.ajaw', 'tzolkin.tone.4'])
    for (const f of facts) {
      expect(f.statement.length).toBeGreaterThan(10)
      expect(f.source).toContain('llm')
      expect(f.topics).toEqual(['事業'])
    }
  })

  it('school 寫明 GMT 584283 與 Dreamspell 取捨', () => {
    expect(tzolkin.school.correlation).toContain('584283')
    expect(tzolkin.school.variant).toContain('Dreamspell')
  })
})
