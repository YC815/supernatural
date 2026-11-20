import { describe, expect, it } from 'vitest'
import type { CastContext, Focus, QuestionInput } from '@/core/types'
import { PALACE_NAMES, XIAOLIUREN_PALACES } from '@/data/xiaoliuren'
import { translateFact } from '@/data/xiaoliuren/translations'
import { chartFromNumbers, hourBranchIndex, xiaoliuren } from './index'

/**
 * 測試對照來源：
 * - 起法口訣「月上起日，日上起時」，六宮順序「大安、留連、速喜、赤口、小吉、空亡」，
 *   見維基百科「六曜」條小六壬一節（出自《增補許真君萬全玉匣記》）：
 *   https://zh.wikipedia.org/wiki/六曜
 *   以下各例皆依此口訣手算：月宮=(月−1)%6，日宮=(月宮+日−1)%6，時宮=(日宮+時支序−1)%6，0=大安。
 * - 農曆日期對照：香港天文台農曆日期 API（與 lunar-javascript 為不同來源）
 *   https://data.weather.gov.hk/weatherAPI/opendata/lunardate.php?date=YYYYMMDD
 *   · 20240210 → 甲辰年正月初一
 *   · 20250128 → 甲辰年十二月廿九
 *   · 20250129 → 乙巳年正月初一
 *   · 20230401 → 癸卯年閏二月十一
 */
const ctx: CastContext = {
  rng: () => {
    throw new Error('小六壬不得使用 ctx.rng')
  },
  now: new Date(0),
}
const focus: Focus = { topic: '感情', timeframe: '不限' }

function ask(askedAt: string, timezone = 'Asia/Taipei'): QuestionInput {
  return { text: '測試', topic: '感情', timeframe: '不限', askedAt, latitude: 25, longitude: 121.5, timezone }
}

describe('xiaoliuren 基本資料', () => {
  it('id、kind、version', () => {
    expect(xiaoliuren.id).toBe('xiaoliuren')
    expect(xiaoliuren.kind).toBe('divination')
    expect(xiaoliuren.version).toBe('1.0.0')
    expect(xiaoliuren.school.order).toBe('大安、留連、速喜、赤口、小吉、空亡')
  })
})

describe('hourBranchIndex', () => {
  it('23 點起算子時', () => {
    expect(hourBranchIndex(23)).toBe(1)
    expect(hourBranchIndex(0)).toBe(1)
    expect(hourBranchIndex(8)).toBe(5) // 辰時 07–08:59
    expect(hourBranchIndex(22)).toBe(12)
  })
})

describe('三宮手算', () => {
  it('正月初一子時：全在大安', () => {
    expect(chartFromNumbers(1, 1, 1)).toEqual({ monthPalace: '大安', dayPalace: '大安', hourPalace: '大安' })
  })
  it('三月初五午時：速喜 → 大安 → 大安', () => {
    // 月宮 (3−1)%6=2 速喜；日宮 (2+4)%6=0 大安；時宮 (0+7−1)%6=0 大安
    expect(chartFromNumbers(3, 5, 7)).toEqual({ monthPalace: '速喜', dayPalace: '大安', hourPalace: '大安' })
  })
  it('十二月廿九辰時：空亡 → 赤口 → 留連', () => {
    // 月宮 11%6=5；日宮 (5+28)%6=3；時宮 (3+4)%6=1
    expect(chartFromNumbers(12, 29, 5)).toEqual({ monthPalace: '空亡', dayPalace: '赤口', hourPalace: '留連' })
  })
  it('六個時辰輪過六宮', () => {
    const hits = [1, 2, 3, 4, 5, 6].map((h) => chartFromNumbers(1, 1, h).hourPalace)
    expect(hits).toEqual([...PALACE_NAMES])
    expect(chartFromNumbers(1, 1, 7).hourPalace).toBe('大安')
  })
})

describe('cast（askedAt → 農曆 → 三宮）', () => {
  it('2024-02-10 08:00 台北＝甲辰正月初一辰時 → 小吉', () => {
    const chart = xiaoliuren.cast(ask('2024-02-10T00:00:00Z'), ctx)
    expect(chart).toMatchObject({ month: 1, day: 1, hour: 5, monthPalace: '大安', dayPalace: '大安', hourPalace: '小吉' })
    expect(chart.lunar).toContain('正月初一')
  })
  it('2025-01-28 08:00 台北＝十二月廿九辰時 → 留連', () => {
    const chart = xiaoliuren.cast(ask('2025-01-28T00:00:00Z'), ctx)
    expect(chart).toMatchObject({ month: 12, day: 29, hour: 5, monthPalace: '空亡', dayPalace: '赤口', hourPalace: '留連' })
  })
  it('23:30 屬子時，日期仍用當地曆日（乙巳正月初一）', () => {
    const chart = xiaoliuren.cast(ask('2025-01-29T15:30:00Z'), ctx) // 台北 2025-01-29 23:30
    expect(chart).toMatchObject({ month: 1, day: 1, hour: 1, hourPalace: '大安' })
  })
  it('閏月照該月數：2023-04-01 14:00 台北＝閏二月十一未時', () => {
    // 月宮 1 留連；日宮 (1+10)%6=5 空亡；時宮 (5+8−1)%6=0 大安
    const chart = xiaoliuren.cast(ask('2023-04-01T06:00:00Z'), ctx)
    expect(chart).toMatchObject({ month: 2, day: 11, hour: 8, monthPalace: '留連', dayPalace: '空亡', hourPalace: '大安' })
  })
  it('依 timezone 換當地時間：同一瞬間在 UTC 與台北可差一個時辰以上', () => {
    const utc = xiaoliuren.cast(ask('2024-02-10T00:00:00Z', 'UTC'), ctx)
    expect(utc.hour).toBe(1) // UTC 00:00 → 子時
    expect(utc.hourPalace).toBe('大安')
  })
  it('同輸入同結果', () => {
    const a = xiaoliuren.cast(ask('2024-06-15T03:20:00Z'), ctx)
    expect(xiaoliuren.cast(ask('2024-06-15T03:20:00Z'), ctx)).toEqual(a)
  })
  it('askedAt 無效就丟錯', () => {
    expect(() => xiaoliuren.cast(ask('not-a-date'), ctx)).toThrow()
  })
})

describe('annotate 與資料', () => {
  it('回傳時宮口訣，id 為 xiaoliuren.palace.<宮名>，帶吉凶', () => {
    const chart = xiaoliuren.cast(ask('2024-02-10T00:00:00Z'), ctx) // 小吉
    const facts = xiaoliuren.annotate(chart, focus)
    expect(facts).toHaveLength(1)
    expect(facts[0]).toMatchObject({
      id: 'xiaoliuren.palace.小吉',
      source: '小六壬·小吉口訣',
      polarity: '吉',
      topics: ['感情'],
    })
    expect(facts[0].statement).toContain('小吉最吉昌')
  })
  it('六宮資料完整、順序正確，且都有白話譯文', () => {
    expect(XIAOLIUREN_PALACES.map((p) => p.name)).toEqual(['大安', '留連', '速喜', '赤口', '小吉', '空亡'])
    for (const p of XIAOLIUREN_PALACES) {
      expect(p.verse.startsWith(p.name)).toBe(true)
      expect(p.verse.split('，')).toHaveLength(8)
      expect(translateFact(`xiaoliuren.palace.${p.name}`)).toBeTruthy()
    }
    expect(translateFact('xiaoliuren.palace.不存在')).toBeUndefined()
  })
})
