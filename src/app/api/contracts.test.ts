import { describe, expect, it } from 'vitest'
import { birthSchema, createProfileRequestSchema, rawBirthSchema, updateProfileRequestSchema } from './contracts'

const rawBirth = {
  date: '1990-05-17',
  time: '08:30',
  city: '台北',
  latitude: 25.03,
  longitude: 121.56,
  timezone: 'Asia/Taipei',
  gender: 'female',
  calendar: 'solar',
}

const birth = {
  instant: '1990-05-17T00:30:00.000Z',
  localCivil: '1990-05-17T08:30',
  trueSolar: '1990-05-17T08:16',
  timeKnown: true,
  latitude: 25.03,
  longitude: 121.56,
  timezone: 'Asia/Taipei',
  gender: 'female',
}

describe('profile schema', () => {
  it('接受完整的出生資料；時辰不詳 time 可為 null', () => {
    expect(createProfileRequestSchema.safeParse({ name: '甲', rawBirth, birth }).success).toBe(true)
    expect(rawBirthSchema.safeParse({ ...rawBirth, time: null }).success).toBe(true)
  })

  it.each([
    ['日期格式', { ...rawBirth, date: '1990/05/17' }],
    ['時間超出範圍', { ...rawBirth, time: '25:00' }],
    ['緯度超出範圍', { ...rawBirth, latitude: 91 }],
    ['無效時區', { ...rawBirth, timezone: 'Mars/Base' }],
    ['性別只分男女', { ...rawBirth, gender: 'other' }],
  ])('rawBirth 拒絕：%s', (_name, value) => {
    expect(rawBirthSchema.safeParse(value).success).toBe(false)
  })

  it('birth 拒絕缺欄位與錯誤的鐘面格式', () => {
    expect(birthSchema.safeParse({ ...birth, timeKnown: undefined }).success).toBe(false)
    expect(birthSchema.safeParse({ ...birth, trueSolar: '1990-05-17 08:16' }).success).toBe(false)
  })

  it('PATCH 全部可省略，但帶了就要合法', () => {
    expect(updateProfileRequestSchema.safeParse({}).success).toBe(true)
    expect(updateProfileRequestSchema.safeParse({ birth: { ...birth, latitude: 'x' } }).success).toBe(false)
  })
})
