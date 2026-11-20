import { beforeEach, describe, expect, it } from 'vitest'
import type { BirthInput, QuestionInput, Reading } from '@/core/types'
import {
  addFollowup,
  createDivination,
  createProfile,
  deleteDivination,
  deleteProfile,
  getDivination,
  getProfile,
  listDivinations,
  listNatalReadingsByProfile,
  listProfiles,
  openDb,
  setDivinationIntegration,
  setDivinationInterpretation,
  setNatalInterpretation,
  updateProfile,
  upsertNatalReading,
  type Db,
  type RawBirth,
} from './index'

const rawBirth: RawBirth = {
  date: '1990-05-17',
  time: null,
  city: '台北',
  latitude: 25.03,
  longitude: 121.56,
  timezone: 'Asia/Taipei',
  gender: 'female',
  calendar: 'solar',
}

const birth: BirthInput = {
  instant: '1990-05-17T04:00:00.000Z',
  localCivil: '1990-05-17T12:00',
  trueSolar: '1990-05-17T11:46',
  timeKnown: false,
  latitude: 25.03,
  longitude: 121.56,
  timezone: 'Asia/Taipei',
  gender: 'female',
}

const question: QuestionInput = {
  text: '今年換工作順利嗎？',
  topic: '事業',
  timeframe: '今年',
  askedAt: '2026-01-02T03:04:05.000Z',
  latitude: 25.03,
  longitude: 121.56,
  timezone: 'Asia/Taipei',
}

const reading = (engine: Reading['engine'], version = '1.0.0'): Reading => ({
  engine,
  version,
  school: { 宮制: '整宮' },
  input: { n: [1, 2, { deep: null }] },
  seed: 'seed-1',
  castAt: '2026-01-02T03:04:05.000Z',
  chart: { 卦: '乾', 爻: [9, 7, 8, 6, 7, 7] },
  facts: [
    { id: 'iching.hex.乾.yao.2', statement: '見龍在田', source: '周易·乾卦·九二', polarity: '吉', topics: ['事業'] },
  ],
})

const newProfile = (db: Db, name = '甲') => createProfile(db, { name, rawBirth, birth })

const newDivination = (db: Db, profileId: string | null = null) =>
  createDivination(db, {
    profileId,
    question,
    seed: 'abc',
    readings: [reading('iching')],
    failures: [],
  })

let db: Db
beforeEach(() => {
  db = openDb(':memory:')
})

describe('profiles', () => {
  it('建立後 JSON 欄位來回一致', () => {
    const p = newProfile(db)
    expect(getProfile(db, p.id)).toEqual(p)
    expect(p.rawBirth).toEqual(rawBirth)
    expect(p.birth).toEqual(birth)
  })

  it('list 回傳全部、update 改欄位並更新 updatedAt、delete 移除', () => {
    const a = newProfile(db, '甲')
    newProfile(db, '乙')
    expect(listProfiles(db)).toHaveLength(2)

    const updated = updateProfile(db, a.id, { name: '丙', rawBirth: { ...rawBirth, time: '12:00' } })
    expect(updated?.name).toBe('丙')
    expect(updated?.rawBirth.time).toBe('12:00')
    expect((updated?.updatedAt ?? "") >= a.updatedAt).toBe(true)

    expect(deleteProfile(db, a.id)).toBe(true)
    expect(getProfile(db, a.id)).toBeUndefined()
    expect(deleteProfile(db, a.id)).toBe(false)
  })
})

describe('natal_readings', () => {
  it('upsert 同鍵覆寫並清掉舊解讀，不同 version 另存', () => {
    const p = newProfile(db)
    const first = upsertNatalReading(db, { profileId: p.id, engine: 'bazi', version: '1', reading: reading('bazi') })
    setNatalInterpretation(db, p.id, 'bazi', '1', { 論點: ['x'] })

    const newReading = { ...reading('bazi'), chart: { changed: true } }
    const again = upsertNatalReading(db, { profileId: p.id, engine: 'bazi', version: '1', reading: newReading })
    upsertNatalReading(db, { profileId: p.id, engine: 'bazi', version: '2', reading: reading('bazi', '2') })

    const rows = listNatalReadingsByProfile(db, p.id)
    expect(rows).toHaveLength(2)
    expect(again.id).toBe(first.id)
    expect(rows[0].reading).toEqual(newReading)
    expect(rows[0].interpretation).toBeNull()
  })

  it('setInterpretation 存進任意 JSON 並可讀回', () => {
    const p = newProfile(db)
    upsertNatalReading(db, { profileId: p.id, engine: 'ziwei', version: '1', reading: reading('ziwei') })
    const out = { claims: [{ text: '命宮', factIds: ['a'] }] }
    setNatalInterpretation(db, p.id, 'ziwei', '1', out)
    expect(listNatalReadingsByProfile(db, p.id)[0].interpretation).toEqual(out)
  })

  it('刪 profile 連帶刪命盤', () => {
    const p = newProfile(db)
    upsertNatalReading(db, { profileId: p.id, engine: 'bazi', version: '1', reading: reading('bazi') })
    deleteProfile(db, p.id)
    expect(listNatalReadingsByProfile(db, p.id)).toEqual([])
  })
})

describe('divinations', () => {
  it('JSON 來回一致，可選欄位預設 null', () => {
    const d = newDivination(db)
    const got = getDivination(db, d.id)
    expect(got).toMatchObject({ question, seed: 'abc', failures: [], followups: [] })
    expect(got?.readings).toEqual([reading('iching')])
    expect(got?.understanding).toBeNull()
    expect(got?.ritual).toBeNull()
    expect(got?.interpretations).toBeNull()
    expect(got?.integration).toBeNull()
  })

  it('profileId 為 null 可建立；篩選只回該 profile', () => {
    const p = newProfile(db)
    const anon = newDivination(db, null)
    const mine = newDivination(db, p.id)
    expect(getDivination(db, anon.id)?.profileId).toBeNull()
    expect(listDivinations(db, { profileId: p.id }).map((d) => d.id)).toEqual([mine.id])
  })

  it('list 新到舊（含同毫秒建立）', () => {
    const ids = [newDivination(db), newDivination(db), newDivination(db)].map((d) => d.id)
    expect(listDivinations(db).map((d) => d.id)).toEqual(ids.reverse())
  })

  it('setInterpretation 依 engine 累加，setIntegration 寫入', () => {
    const d = newDivination(db)
    setDivinationInterpretation(db, d.id, 'iching', { a: 1 })
    setDivinationInterpretation(db, d.id, 'tarot', { b: 2 })
    setDivinationIntegration(db, d.id, { summary: '綜合' })
    const got = getDivination(db, d.id)
    expect(got?.interpretations).toEqual({ iching: { a: 1 }, tarot: { b: 2 } })
    expect(got?.integration).toEqual({ summary: '綜合' })
    expect(setDivinationInterpretation(db, 'nope', 'iching', 1)).toBeUndefined()
  })

  it('followups 依序回傳，刪 divination 連帶刪', () => {
    const d = newDivination(db)
    addFollowup(db, d.id, 'user', '再多說一點')
    addFollowup(db, d.id, 'assistant', '好')
    expect(getDivination(db, d.id)?.followups.map((f) => [f.role, f.content])).toEqual([
      ['user', '再多說一點'],
      ['assistant', '好'],
    ])
    expect(deleteDivination(db, d.id)).toBe(true)
    expect(getDivination(db, d.id)).toBeUndefined()
    expect(() => addFollowup(db, d.id, 'user', 'x')).toThrow()
  })

  it('刪 profile 保留占卜紀錄，profileId 變 null', () => {
    const p = newProfile(db)
    const d = newDivination(db, p.id)
    deleteProfile(db, p.id)
    expect(getDivination(db, d.id)?.profileId).toBeNull()
  })
})

describe('migrations', () => {
  it('同一個資料庫檔重複開啟（重複套用）不壞且資料保留', async () => {
    const { mkdtempSync } = await import('node:fs')
    const { tmpdir } = await import('node:os')
    const { join } = await import('node:path')
    const path = join(mkdtempSync(join(tmpdir(), 'sn-db-')), 'nested', 'x.db')

    const first = openDb(path)
    const p = newProfile(first)
    const second = openDb(path)
    expect(getProfile(second, p.id)).toEqual(p)
  })
})
