import { describe, expect, it } from 'vitest'
import type { BirthInput, CastContext, Focus } from '@/core/types'
import { name, wuge } from './index'

// 筆畫為康熙筆畫（breezyreeds/kangxi-strokecount）；五格規則為熊崎式假數派，
// 對照 shunshi-ai/naming-mcp wuge.ts 與其 README 範例。rng 與 now 一用就丟錯。
const ctx: CastContext = {
  rng: () => {
    throw new Error('name 不該用 rng')
  },
  get now(): Date {
    throw new Error('name 不該用 now')
  },
}
const focus: Focus = { topic: '事業', timeframe: '不限' }

function birth(fullName?: string): BirthInput {
  return {
    instant: '2000-01-01T00:00:00Z',
    localCivil: '2000-01-01T08:00',
    trueSolar: '2000-01-01T08:00',
    timeKnown: true,
    latitude: 25,
    longitude: 121.5,
    timezone: 'Asia/Taipei',
    gender: 'male',
    ...(fullName === undefined ? {} : { fullName }),
  }
}

describe('wuge', () => {
  it('naming-mcp README 範例：姓 7 畫、名 11+12', () => {
    expect(wuge([7], [11, 12])).toEqual({ tian: 8, ren: 18, di: 23, wai: 13, zong: 30 })
  })
  it('單姓單名：外格固定 2（姓 5、名 8）', () => {
    // 天 6、人 13、地 9、外 2、總 13（總格不含假數）
    expect(wuge([5], [8])).toEqual({ tian: 6, ren: 13, di: 9, wai: 2, zong: 13 })
  })
  it('複姓單名：外格＝姓首+1（姓 7+9、名 8）', () => {
    expect(wuge([7, 9], [8])).toEqual({ tian: 16, ren: 17, di: 9, wai: 8, zong: 24 })
  })
  it('複姓雙名：外格＝姓首+名末（姓 7+9、名 8+6）', () => {
    expect(wuge([7, 9], [8, 6])).toEqual({ tian: 16, ren: 17, di: 14, wai: 13, zong: 30 })
  })
})

describe('cast', () => {
  it('陳友駿：陳16 友4 駿17 → 天17 人20 地21 外18 總37', () => {
    const chart = name.cast(birth('陳友駿'), ctx)
    expect(chart.surname).toEqual([{ char: '陳', strokes: 16 }])
    expect(chart.given.map((c) => c.strokes)).toEqual([4, 17])
    expect(chart.grids).toEqual({ tian: 17, ren: 20, di: 21, wai: 18, zong: 37 })
    expect(chart.wuxing).toEqual({ tian: '金', ren: '水', di: '木', wai: '金', zong: '金' })
    expect(chart.sancai.combo).toBe('金水木')
  })

  it('複姓單名：歐陽(15+17)＋友(4)', () => {
    expect(name.cast(birth('歐陽友'), ctx).grids).toEqual({ tian: 32, ren: 21, di: 5, wai: 16, zong: 36 })
  })

  it('複姓雙名：歐陽(15+17)＋友(4)駿(17)', () => {
    expect(name.cast(birth('歐陽友駿'), ctx).grids).toEqual({ tian: 32, ren: 21, di: 21, wai: 32, zong: 53 })
  })

  it('單姓單名：林(8)＋友(4)', () => {
    expect(name.cast(birth('林友'), ctx).grids).toEqual({ tian: 9, ren: 12, di: 5, wai: 2, zong: 12 })
  })

  it('沒填姓名丟錯', () => {
    expect(() => name.cast(birth(), ctx)).toThrow('沒有填姓名，無法算姓名學')
  })
  it('查無筆畫的字丟錯', () => {
    expect(() => name.cast(birth('陳A'), ctx)).toThrow('查不到「A」的康熙筆畫')
  })
  it('名字超過兩字丟錯', () => {
    expect(() => name.cast(birth('陳友駿駿'), ctx)).toThrow('超過兩字')
  })
})

describe('annotate', () => {
  const facts = name.annotate(name.cast(birth('陳友駿'), ctx), focus)
  it('每格一條加三才一條，id 唯一', () => {
    expect(facts).toHaveLength(6)
    expect(facts.map((f) => f.id).slice(0, 5)).toEqual([
      'name.wuge.天格',
      'name.wuge.人格',
      'name.wuge.地格',
      'name.wuge.外格',
      'name.wuge.總格',
    ])
    expect(facts[5].id).toBe('name.sancai.金水木')
    expect(new Set(facts.map((f) => f.id)).size).toBe(6)
  })
  it('來源標 naming-mcp 整理，不是熊崎原典', () => {
    for (const f of facts) {
      expect(f.source).toContain('naming-mcp 整理')
      expect(f.source).not.toContain('熊崎')
    }
  })
})
