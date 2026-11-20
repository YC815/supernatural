import { describe, expect, it } from 'vitest'
import type { BirthInput, CastContext, Focus } from '@/core/types'
import { XIU } from '@/data/xiu'
import { sukuyoMansion, xiu } from './index'

/**
 * 對照來源：
 * [七曜] 值日星宿的七曜必與當日星期相配（日曜日：房虛昴星；月曜日：心危畢張；火曜日：尾室觜翼；
 *   水曜日：箕壁參軫；木曜日：斗奎井角；金曜日：牛婁鬼亢；土曜日：女胃柳氐），此為二十八宿通則。
 * [錨點] 2000-01-01 為星期六，值日星宿為胃（土曜），與上述通則一致；2000-01-02 為昴（日曜）。
 * [宿曜經] 農曆正月一日當室宿（月宿表首項）；2000-02-05 為農曆庚辰年正月初一（萬年曆）。
 * 未對照線上排盤程式；僅 [七曜] 通則為獨立驗證，錨點日期的星宿名取自套件輸出。
 */
const ctx: CastContext = {
  rng: () => {
    throw new Error('不得使用 rng')
  },
  now: new Date(0),
}
const focus: Focus = { topic: '其他', timeframe: '不限' }

function input(date: string, timeKnown = true): BirthInput {
  const t = `${date}T${timeKnown ? '08:30' : '12:00'}`
  return {
    instant: '2000-01-01T00:00:00Z',
    localCivil: t,
    trueSolar: t,
    timeKnown,
    latitude: 25,
    longitude: 121.5,
    timezone: 'Asia/Taipei',
    gender: 'male',
  }
}

const WEEKDAY_ELEMENT = ['日', '月', '火', '水', '木', '金', '土']

describe('xiu 本命宿', () => {
  it('2000-01-01 → 胃土彘；2000-01-02 → 昴日雞', () => {
    expect(xiu.cast(input('2000-01-01'), ctx).primary).toMatchObject({ name: '胃', element: '土', animal: '彘' })
    expect(xiu.cast(input('2000-01-02'), ctx).primary).toMatchObject({ name: '昴', element: '日', animal: '雞' })
  })

  it('七曜通則：400 天內值日星宿的七曜都等於當日星期', () => {
    for (let i = 0; i < 400; i++) {
      const d = new Date(Date.UTC(1990, 0, 1 + i))
      const s = d.toISOString().slice(0, 10)
      expect(xiu.cast(input(s), ctx).primary.element).toBe(WEEKDAY_ELEMENT[d.getUTCDay()])
    }
  })

  it('時辰不詳不影響結果', () => {
    expect(xiu.cast(input('1995-06-15', false), ctx)).toEqual(xiu.cast(input('1995-06-15', true), ctx))
  })

  it('同輸入同輸出', () => {
    expect(xiu.cast(input('1988-03-09'), ctx)).toEqual(xiu.cast(input('1988-03-09'), ctx))
  })
})

describe('宿曜經對照', () => {
  it('2000-02-05（農曆正月初一）→ 室；初二 → 壁', () => {
    expect(xiu.cast(input('2000-02-05'), ctx).sukuyo).toMatchObject({ lunarMonth: 1, lunarDay: 1, name: '室' })
    expect(xiu.cast(input('2000-02-06'), ctx).sukuyo.name).toBe('壁')
  })

  it('月宿表：各月一日', () => {
    const got = Array.from({ length: 12 }, (_, i) => sukuyoMansion(i + 1, 1)).join('')
    expect(got).toBe('室奎胃畢參鬼張角氐心斗虛')
  })

  it('三十日不超出二十七宿循環', () => {
    expect(sukuyoMansion(1, 28)).toBe('室')
  })
})

describe('annotate', () => {
  it('Fact id 與歌訣', () => {
    const chart = xiu.cast(input('2000-01-01'), ctx)
    const facts = xiu.annotate(chart, focus)
    expect(facts).toHaveLength(1)
    expect(facts[0].id).toBe('xiu.zhiri.胃')
    expect(facts[0].polarity).toBe('吉')
    expect(facts[0].statement).toContain('胃星造作事如何')
  })
})

describe('資料', () => {
  it('28 宿齊全、歌訣非空', () => {
    expect(XIU).toHaveLength(28)
    for (const x of XIU) expect(x.song.length).toBeGreaterThan(20)
  })
})
