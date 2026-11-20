import { describe, expect, it } from 'vitest'
import {
  equationOfTimeMinutes,
  normalizeBirth,
  standardOffsetMinutes,
  trueSolarTime,
  utcToZoned,
  zonedToUtc,
} from './time'

/** 兩個 'YYYY-MM-DDTHH:mm' 欄位的差（分鐘，a − b）。 */
function diffMinutes(a: string, b: string): number {
  return (Date.parse(`${a}:00Z`) - Date.parse(`${b}:00Z`)) / 60_000
}

describe('zonedToUtc / utcToZoned', () => {
  // 對照：本機 Intl（IANA tzdata）實測 1975-07-01T03:00Z 在 Asia/Taipei 為 12:00 GMT+9，
  // 1980-07-01T03:00Z 為 11:00 GMT+8；與中央氣象署公告台灣夏令時 1974–1975、1979 一致。
  it('台灣 1975 夏令時：中午 12:00 是 UTC+9', () => {
    expect(zonedToUtc('1975-07-01T12:00', 'Asia/Taipei').toISOString()).toBe(
      '1975-07-01T03:00:00.000Z',
    )
  })

  it('台灣 1980 之後同日無夏令時：UTC+8', () => {
    expect(zonedToUtc('1980-07-01T12:00', 'Asia/Taipei').toISOString()).toBe(
      '1980-07-01T04:00:00.000Z',
    )
  })

  it('utcToZoned 是 zonedToUtc 的反函數', () => {
    const d = zonedToUtc('1975-07-01T12:00', 'Asia/Taipei')
    expect(utcToZoned(d, 'Asia/Taipei')).toBe('1975-07-01T12:00')
  })

  // 對照：America/New_York 2024-03-10 02:00 撥快到 03:00（IANA tzdata）。
  it('不存在的鐘面時間：用撥快前的偏移解讀', () => {
    expect(zonedToUtc('2024-03-10T02:30', 'America/New_York').toISOString()).toBe(
      '2024-03-10T07:30:00.000Z',
    )
  })

  // 對照：America/New_York 2024-11-03 02:00 EDT 撥回 01:00 EST，01:30 出現兩次。
  it('重複的鐘面時間：取較早的（夏令時側）', () => {
    expect(zonedToUtc('2024-11-03T01:30', 'America/New_York').toISOString()).toBe(
      '2024-11-03T05:30:00.000Z',
    )
  })

  it('格式錯誤或不存在的日期會丟錯', () => {
    expect(() => zonedToUtc('2024-02-30T10:00', 'Asia/Taipei')).toThrow()
    expect(() => zonedToUtc('2024-02-28 10:00', 'Asia/Taipei')).toThrow()
  })
})

describe('standardOffsetMinutes', () => {
  it('台灣：夏令時年份與一般年份都是 +480', () => {
    expect(standardOffsetMinutes(1975, 'Asia/Taipei')).toBe(480)
    expect(standardOffsetMinutes(2000, 'Asia/Taipei')).toBe(480)
  })

  it('北半球夏令時：紐約 −300、倫敦 0', () => {
    expect(standardOffsetMinutes(2024, 'America/New_York')).toBe(-300)
    expect(standardOffsetMinutes(2024, 'Europe/London')).toBe(0)
  })

  // 對照：雪梨標準時 AEST = UTC+10，夏令時（10 月–4 月）為 UTC+11。
  it('南半球夏令時在年初：雪梨 +600', () => {
    expect(standardOffsetMinutes(2024, 'Australia/Sydney')).toBe(600)
  })
})

describe('equationOfTimeMinutes', () => {
  // 對照：天文年曆／NOAA 通用均時差曲線，2 月中最低約 −14.2 分、11 月初最高約 +16.4 分。
  it('2 月中約 −14 分', () => {
    const e = equationOfTimeMinutes(new Date('2024-02-11T12:00:00Z'))
    expect(Math.abs(e - -14.2)).toBeLessThanOrEqual(1)
  })

  it('11 月初約 +16 分', () => {
    const e = equationOfTimeMinutes(new Date('2024-11-03T12:00:00Z'))
    expect(Math.abs(e - 16.4)).toBeLessThanOrEqual(1)
  })

  // 對照：均時差一年四個零點約 4/15、6/13、9/1、12/25（通用值）。
  it.each(['2024-04-15', '2024-06-13', '2024-09-01', '2024-12-25'])('%s 附近接近 0', (d) => {
    const e = equationOfTimeMinutes(new Date(`${d}T12:00:00Z`))
    expect(Math.abs(e)).toBeLessThanOrEqual(1)
  })

  it('1970 年以前的日期也算得出合理值', () => {
    const e = equationOfTimeMinutes(new Date('1950-02-11T12:00:00Z'))
    expect(Math.abs(e - -14.2)).toBeLessThanOrEqual(1.5)
  })
})

describe('trueSolarTime', () => {
  // 均時差約 0 的 2024-04-15，真太陽時 − 鐘面時間 ≈ 經度×4 − 偏移。
  it('台北 121.56°E 相對 UTC+8 約 +6 分', () => {
    const t = new Date('2024-04-15T04:00:00Z') // 當地 12:00
    const d = diffMinutes(trueSolarTime(t, 121.56), '2024-04-15T12:00')
    expect(Math.abs(d - 6.2)).toBeLessThanOrEqual(1.5)
  })

  it('烏魯木齊 87.6°E 用 Asia/Shanghai 時差約 −2 小時 10 分', () => {
    const t = new Date('2024-04-15T04:00:00Z')
    const d = diffMinutes(trueSolarTime(t, 87.6), '2024-04-15T12:00')
    expect(Math.abs(d - -129.6)).toBeLessThanOrEqual(1.5)
  })

  it('負經度（紐約 −74.01°）：夏令時下真太陽時比鐘面早', () => {
    const t = zonedToUtc('2024-04-15T12:00', 'America/New_York')
    const d = diffMinutes(trueSolarTime(t, -74.01), '2024-04-15T12:00')
    // 經度 −296 分 + 240 分（UTC−4）≈ −56 分
    expect(Math.abs(d - -56)).toBeLessThanOrEqual(1.5)
  })

  it('跨日：烏魯木齊當地 00:30 的真太陽時落在前一天', () => {
    const t = zonedToUtc('2024-04-15T00:30', 'Asia/Shanghai')
    expect(trueSolarTime(t, 87.6).startsWith('2024-04-14T')).toBe(true)
  })
})

describe('normalizeBirth', () => {
  const taipei = {
    latitude: 25.04,
    longitude: 121.56,
    timezone: 'Asia/Taipei',
    gender: 'female' as const,
  }

  it('台灣 1975 夏令時：instant 03:00Z、localCivil 扣回 11:00', () => {
    const b = normalizeBirth({ ...taipei, date: '1975-07-01', time: '12:00' })
    expect(b.instant).toBe('1975-07-01T03:00:00.000Z')
    expect(b.localCivil).toBe('1975-07-01T11:00')
    expect(b.timeKnown).toBe(true)
  })

  it('1980 無夏令時：localCivil 等於鐘面時間', () => {
    const b = normalizeBirth({ ...taipei, date: '1980-07-01', time: '12:00' })
    expect(b.localCivil).toBe('1980-07-01T12:00')
  })

  it('時辰不詳：以 12:00 計算並標 timeKnown false', () => {
    const b = normalizeBirth({ ...taipei, date: '1990-05-20', time: null })
    expect(b.timeKnown).toBe(false)
    expect(b.localCivil).toBe('1990-05-20T12:00')
    expect(b.instant).toBe('1990-05-20T04:00:00.000Z')
  })

  it('跨日：夏令時 00:30 扣回後落在前一天 23:30', () => {
    const b = normalizeBirth({ ...taipei, date: '1975-07-01', time: '00:30' })
    expect(b.instant).toBe('1975-06-30T15:30:00.000Z')
    expect(b.localCivil).toBe('1975-06-30T23:30')
  })

  it('南半球夏令時：雪梨 1 月 12:00 的 localCivil 為 11:00', () => {
    const b = normalizeBirth({
      date: '2024-01-15',
      time: '12:00',
      latitude: -33.87,
      longitude: 151.21,
      timezone: 'Australia/Sydney',
      gender: 'male',
    })
    expect(b.instant).toBe('2024-01-15T01:00:00.000Z')
    expect(b.localCivil).toBe('2024-01-15T11:00')
  })

  it('保留經緯度、時區、性別，trueSolar 為合法格式', () => {
    const b = normalizeBirth({ ...taipei, date: '1990-05-20', time: '08:30' })
    expect(b).toMatchObject(taipei)
    expect(b.trueSolar).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
  })
})
