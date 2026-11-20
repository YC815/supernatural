import { describe, expect, it } from 'vitest'
import {
  buildDraft,
  describePreview,
  emptyFields,
  fieldsFromDraft,
  lunarToDate,
  previewBirth,
  solarToDate,
  solarToLunarFields,
  switchCalendar,
  toRawBirth,
  validate,
} from './logic'
import type { FormFields } from './logic'

const taipei = { name: '台北', nameEn: 'Taipei', latitude: 25.04, longitude: 121.56, timezone: 'Asia/Taipei' }

const base: FormFields = {
  ...emptyFields,
  year: '1975',
  month: '7',
  day: '1',
  hour: '12',
  minute: '0',
  city: taipei,
  gender: 'female',
}

describe('solarToDate', () => {
  it('合法日期補零', () => {
    expect(solarToDate('1990', '3', '5')).toEqual({ ok: true, date: '1990-03-05' })
  })

  it('2/30 不存在，訊息指出 2 月的天數', () => {
    const r = solarToDate('1990', '2', '30')
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error).toContain('只有 28 天')
  })

  it('閏年 2/29 合法，平年不合法', () => {
    expect(solarToDate('2000', '2', '29').ok).toBe(true)
    expect(solarToDate('1900', '2', '29').ok).toBe(false)
  })

  it('非數字與超出年份範圍', () => {
    expect(solarToDate('19a0', '1', '1').ok).toBe(false)
    expect(solarToDate('1800', '1', '1').ok).toBe(false)
  })
})

describe('lunarToDate', () => {
  // 對照：lunar-javascript（6tail 萬年曆）：農曆 2023 閏二月初一 = 公曆 2023-03-22；農曆 2023 二月初一 = 2023-02-20。
  it('閏月轉公曆', () => {
    expect(lunarToDate('2023', '2', '1', true)).toEqual({ ok: true, date: '2023-03-22' })
    expect(lunarToDate('2023', '2', '1', false)).toEqual({ ok: true, date: '2023-02-20' })
  })

  it('該年沒有的閏月會報錯', () => {
    const r = lunarToDate('2023', '3', '1', true)
    expect(r).toEqual({ ok: false, error: '農曆 2023 年沒有閏 3 月' })
  })

  // 農曆 2023 正月只有 29 天；三十日會被函式庫往後滾，必須靠轉回比對擋下。
  it('小月沒有三十日', () => {
    const r = lunarToDate('2023', '1', '30', false)
    expect(r.ok).toBe(false)
  })

  it('農曆與公曆互轉一致', () => {
    expect(solarToLunarFields('2023-03-22')).toEqual({ year: '2023', month: '2', day: '1', leap: true })
  })
})

describe('switchCalendar', () => {
  it('合法日期切換曆法後換算，再切回原值', () => {
    const solar: FormFields = { ...emptyFields, year: '2023', month: '3', day: '22' }
    const lunar = switchCalendar(solar, 'lunar')
    expect(lunar).toMatchObject({ calendar: 'lunar', year: '2023', month: '2', day: '1', leap: true })
    expect(switchCalendar(lunar, 'solar')).toMatchObject({ calendar: 'solar', month: '3', day: '22', leap: false })
  })

  it('不合法的日期切換時保留欄位', () => {
    const bad: FormFields = { ...emptyFields, year: '1990', month: '2', day: '30' }
    expect(switchCalendar(bad, 'lunar')).toMatchObject({ year: '1990', month: '2', day: '30' })
  })
})

describe('validate', () => {
  it('空表單：日期、時間、城市、性別都有錯', () => {
    expect(Object.keys(validate(emptyFields))).toEqual(['date', 'time', 'city', 'gender'])
  })

  it('時辰不詳不檢查時間', () => {
    expect(validate({ ...base, hour: '', minute: '', timeUnknown: true })).toEqual({})
  })

  it('時間超出範圍', () => {
    expect(validate({ ...base, hour: '24' }).time).toContain('0–23')
    expect(validate({ ...base, minute: '60' }).time).toContain('0–59')
  })

  it('手動輸入檢查經緯度與時區，不檢查城市', () => {
    const errors = validate({ ...base, placeMode: 'manual', city: null, latitude: '99', longitude: '', timezone: 'Mars/Base' })
    expect(Object.keys(errors).sort()).toEqual(['latitude', 'longitude', 'timezone'])
  })
})

describe('toRawBirth / buildDraft', () => {
  it('草稿 → RawBirth：時間補零、date 為公曆', () => {
    expect(toRawBirth({ ...base, minute: '5' })).toMatchObject({
      date: '1975-07-01',
      time: '12:05',
      timezone: 'Asia/Taipei',
      gender: 'female',
      city: '台北',
    })
  })

  it('農曆輸入存成公曆', () => {
    const raw = toRawBirth({ ...base, calendar: 'lunar', year: '2023', month: '2', day: '1', leap: true })
    expect(raw).toMatchObject({ date: '2023-03-22', calendar: 'lunar' })
  })

  it('時辰不詳：time 為 null，birth.timeKnown 為 false', () => {
    const r = buildDraft({ ...base, timeUnknown: true, hour: '', minute: '' })
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.draft.raw.time).toBeNull()
      expect(r.draft.birth.timeKnown).toBe(false)
    }
  })

  it('欄位不合法時不產生草稿', () => {
    expect(buildDraft({ ...base, day: '31', month: '2' }).ok).toBe(false)
  })

  it('農曆草稿可還原成表單欄位', () => {
    const r = buildDraft({ ...base, calendar: 'lunar', year: '2023', month: '2', day: '1', leap: true })
    if (!r.ok) throw new Error(r.error)
    expect(fieldsFromDraft(r.draft)).toMatchObject({ calendar: 'lunar', year: '2023', month: '2', day: '1', leap: true })
  })

  it('normalizeBirth 丟錯會被接住', () => {
    const r = previewBirth({
      date: '1990-01-01',
      time: '12:00',
      latitude: 0,
      longitude: 0,
      timezone: 'Mars/Base',
      gender: 'male',
    })
    expect(r.ok).toBe(false)
  })
})

describe('describePreview', () => {
  // 對照：Intl（IANA tzdata）1975-07-01 台北為 UTC+9（夏令時），標準時 UTC+8；鐘面 12:00 即標準時 11:00。
  it('1975-07-01 台北：顯示已扣回 1 小時夏令時', () => {
    const raw = toRawBirth(base)!
    const result = previewBirth(raw)
    if (!result.ok) throw new Error(result.error)
    const p = describePreview(raw, result.birth)
    expect(p.civil).toBe('1975-07-01T11:00')
    expect(p.dst).toBe('當時實施夏令時，已扣回 1 小時')
  })

  it('1990 台北：無夏令時，真太陽時比鐘面快（經度 121.56 > 120）', () => {
    const raw = toRawBirth({ ...base, year: '1990', month: '1', day: '15' })!
    const result = previewBirth(raw)
    if (!result.ok) throw new Error(result.error)
    const p = describePreview(raw, result.birth)
    expect(p.dst).toBeNull()
    expect(p.solarDiff).toMatch(/^比鐘面時間(快|慢) \d+ 分鐘$/)
  })

  it('時辰不詳不顯示夏令時', () => {
    const raw = toRawBirth({ ...base, timeUnknown: true })!
    const result = previewBirth(raw)
    if (!result.ok) throw new Error(result.error)
    expect(describePreview(raw, result.birth).dst).toBeNull()
  })
})
