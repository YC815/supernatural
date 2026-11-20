import { describe, expect, it } from 'vitest'
import type { BirthInput, CastContext, Focus } from '@/core/types'
import { relationsOf, shengxiao } from './index'

/**
 * 對照來源：
 * [立春] 紫金山天文台節氣表（北京時間）：2024 立春 02-04 16:27:08；2000 立春 02-04 20:40；2026 立春 02-04 04:02。
 * [春節] 香港天文台公曆農曆對照：2000-02-05 庚辰年正月初一；2024-02-10 甲辰年正月初一。
 * [犯太歲] 通行年度「犯太歲」公布（民間通行說法，各命理網站一致）：
 *   2024 甲辰龍年：龍（值、自刑）、狗（沖）、兔（害）、牛（破）；
 *   2025 乙巳蛇年：蛇（值）、豬（沖）、虎（刑、害）、猴（刑、破）；
 *   2026 丙午馬年：馬（值、自刑）、鼠（沖）、牛（害）、兔（破）。
 * 三合：申子辰、亥卯未、寅午戌、巳酉丑；六合：子丑、寅亥、卯戌、辰酉、巳申、午未。
 */

const focus: Focus = { topic: '事業', timeframe: '今年' }
const ctxAt = (iso: string): CastContext => ({
  rng: () => {
    throw new Error('生肖不得使用 rng')
  },
  now: new Date(iso),
})

function input(trueSolar: string, timeKnown = true): BirthInput {
  return {
    instant: '2000-01-01T00:00:00Z',
    localCivil: trueSolar,
    trueSolar,
    timeKnown,
    latitude: 25,
    longitude: 121.5,
    timezone: 'Asia/Taipei',
    gender: 'female',
  }
}

describe('犯太歲（對照通行年度公布）', () => {
  const zhis = '子丑寅卯辰巳午未申酉戌亥'
  const fanOf = (taisui: string) => [...zhis].filter((z) => relationsOf(z, taisui).some((r) => ['zhi', 'chong', 'xing', 'zixing', 'hai', 'po'].includes(r)))

  it('2024 甲辰：辰 戌 卯 丑', () => {
    expect(fanOf('辰').sort()).toEqual(['丑', '卯', '戌', '辰'].sort())
    expect(relationsOf('辰', '辰')).toEqual(['zhi', 'zixing'])
    expect(relationsOf('戌', '辰')).toEqual(['chong'])
    expect(relationsOf('卯', '辰')).toEqual(['hai'])
    expect(relationsOf('丑', '辰')).toEqual(['po'])
  })

  it('2025 乙巳：巳 亥 寅 申', () => {
    expect(fanOf('巳').sort()).toEqual(['亥', '寅', '巳', '申'].sort())
    expect(relationsOf('寅', '巳')).toEqual(['xing', 'hai'])
    expect(relationsOf('申', '巳')).toEqual(['xing', 'po', 'liuhe'])
  })

  it('2026 丙午：午 子 丑 卯', () => {
    expect(fanOf('午').sort()).toEqual(['丑', '午', '卯', '子'].sort())
  })

  it('三合、六合太歲', () => {
    expect(relationsOf('申', '辰')).toEqual(['sanhe'])
    expect(relationsOf('酉', '辰')).toEqual(['liuhe'])
    expect(relationsOf('未', '午')).toEqual(['liuhe'])
  })
})

describe('排盤', () => {
  const now2026 = ctxAt('2026-11-20T04:00:00Z')

  it('2000-03-01 生 → 庚辰龍；2026 丙午馬年，龍與馬無犯', () => {
    const c = shengxiao.cast(input('2000-03-01T10:00'), now2026)
    expect(c.birth).toMatchObject({ ganZhi: '庚辰', zhi: '辰', zodiac: '龍', byLunarNewYear: null, boundaryAmbiguous: false })
    expect(c.taisui).toEqual({ ganZhi: '丙午', zhi: '午', zodiac: '馬' })
    expect(c.relations).toEqual([])
    expect(c.fanTaisui).toBe(false)
    expect(c.friends.sanhe.map((s) => s.zodiac)).toEqual(['猴', '鼠'])
    expect(c.friends.liuhe).toEqual({ zhi: '酉', zodiac: '雞' })
  })

  it('生肖立春分界：2000-02-04 20:40（北京）立春，之前屬兔、之後屬龍；春節 02-05 才換農曆年', () => {
    const before = shengxiao.cast(input('2000-02-04T12:00'), now2026)
    expect(before.birth.zodiac).toBe('兔')
    const after = shengxiao.cast(input('2000-02-04T22:00'), now2026)
    expect(after.birth.zodiac).toBe('龍')
    // 立春後、春節前：以農曆正月初一論仍屬兔
    expect(after.birth.byLunarNewYear).toEqual({ ganZhi: '己卯', zhi: '卯', zodiac: '兔' })
    // 春節（2000-02-05）之後兩制一致
    const cny = shengxiao.cast(input('2000-02-05T12:00'), now2026)
    expect(cny.birth.zodiac).toBe('龍')
    expect(cny.birth.byLunarNewYear).toBeNull()
  })

  it('時辰不詳且生於立春當天：標記 boundaryAmbiguous', () => {
    const c = shengxiao.cast(input('2000-02-04T12:00', false), now2026)
    expect(c.birth.boundaryAmbiguous).toBe(true)
    const d = shengxiao.cast(input('2000-02-10T12:00', false), now2026)
    expect(d.birth.boundaryAmbiguous).toBe(false)
  })

  it('流年太歲在立春換年：2026-02-03 仍乙巳，2026-02-05 起丙午（立春 02-04 04:02 北京）', () => {
    const a = shengxiao.cast(input('2000-03-01T10:00'), ctxAt('2026-02-03T12:00:00Z'))
    expect(a.taisui.ganZhi).toBe('乙巳')
    const b = shengxiao.cast(input('2000-03-01T10:00'), ctxAt('2026-02-04T12:00:00Z'))
    expect(b.taisui.ganZhi).toBe('丙午')
  })

  it('流年以北京時間換算：2026-02-03T20:00Z = 北京 04:00 未到立春，20:30Z = 04:30 已過', () => {
    expect(shengxiao.cast(input('2000-03-01T10:00'), ctxAt('2026-02-03T20:00:00Z')).taisui.ganZhi).toBe('乙巳')
    const c = shengxiao.cast(input('2000-03-01T10:00'), ctxAt('2026-02-03T20:30:00Z'))
    expect(c.taisui.ganZhi).toBe('丙午')
  })

  it('1999 屬兔遇 2024 甲辰：害太歲', () => {
    const c = shengxiao.cast(input('1999-06-01T10:00'), ctxAt('2024-06-01T00:00:00Z'))
    expect(c.birth.zodiac).toBe('兔')
    expect(c.taisui.zodiac).toBe('龍')
    expect(c.relations).toEqual(['hai'])
    expect(c.fanTaisui).toBe(true)
  })
})

describe('annotate', () => {
  it('犯太歲出對應斷語；一律附三合與六合', () => {
    const c = shengxiao.cast(input('1999-06-01T10:00'), ctxAt('2024-06-01T00:00:00Z'))
    const facts = shengxiao.annotate(c, focus)
    expect(facts.map((f) => f.id)).toEqual(['shengxiao.taisui.hai', 'shengxiao.zodiac.sanhe', 'shengxiao.zodiac.liuhe'])
    expect(facts[0].polarity).toBe('凶')
    expect(facts[0].statement).toContain('屬兔')
    expect(facts[0].statement).toContain('害太歲')
    expect(new Set(facts.map((f) => f.id)).size).toBe(facts.length)
  })

  it('巳遇巳以外的多重關係：每項各一則', () => {
    const c = shengxiao.cast(input('1992-06-01T10:00'), ctxAt('2025-06-01T00:00:00Z')) // 壬申猴遇乙巳
    expect(c.birth.zodiac).toBe('猴')
    expect(c.relations).toEqual(['xing', 'po', 'liuhe'])
    const ids = shengxiao.annotate(c, focus).map((f) => f.id)
    expect(ids).toEqual(
      expect.arrayContaining(['shengxiao.taisui.xing', 'shengxiao.taisui.po', 'shengxiao.taisui.liuhe']),
    )
  })

  it('同樣輸入結果相同', () => {
    const a = shengxiao.cast(input('1999-06-01T10:00'), ctxAt('2024-06-01T00:00:00Z'))
    const b = shengxiao.cast(input('1999-06-01T10:00'), ctxAt('2024-06-01T00:00:00Z'))
    expect(a).toEqual(b)
  })
})
