import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { QuestionInput } from '@/core/types'
import { castDivination, castNatal, resolveCity, selectEngines, verifyCitations } from './cast'
import { deleteProfile, listProfiles, loadProfile, saveProfile } from './profiles'

const NOW = new Date('2026-01-01T00:00:00Z')
const FOCUS = { topic: '事業', timeframe: '不限' } as const
const OPTS = { seed: 'fixed', now: NOW, focus: FOCUS }

// 1990-05-15 08:30 台北：庚午年、辛巳月（立夏 5/6 之後）。對照：香港天文台農曆對照表／萬年曆。
const BIRTH = {
  date: '1990-05-15',
  time: '08:30',
  latitude: 25.04,
  longitude: 121.56,
  timezone: 'Asia/Taipei',
  gender: 'male',
} as const

const QUESTION: QuestionInput = {
  text: '該不該換工作',
  topic: '事業',
  timeframe: '不限',
  askedAt: NOW.toISOString(),
  latitude: 25.04,
  longitude: 121.56,
  timezone: 'Asia/Taipei',
}

describe('selectEngines', () => {
  it('all 取整類', () => {
    expect(selectEngines('all', 'natal').every((e) => e.kind === 'natal')).toBe(true)
  })
  it('拒絕類別不符與不存在的 id', () => {
    expect(() => selectEngines('bazi', 'divination')).toThrow('看人')
    expect(() => selectEngines('nope', 'natal')).toThrow('沒有這個 engine')
  })
})

describe('resolveCity', () => {
  it('臺／台通用，查不到給相近建議', () => {
    expect(resolveCity('臺北').timezone).toBe('Asia/Taipei')
    expect(() => resolveCity('不存在的城')).toThrow('城市表裡沒有')
  })
})

describe('castNatal', () => {
  it('從原始出生資料正規化後起盤', () => {
    const { readings, failures } = castNatal(selectEngines('bazi', 'natal'), BIRTH, OPTS)
    expect(failures).toEqual([])
    const chart = readings[0].chart as { pillars: { year: { gan: string; zhi: string }; month: { gan: string; zhi: string } } }
    expect(chart.pillars.year.gan + chart.pillars.year.zhi).toBe('庚午')
    expect(chart.pillars.month.gan + chart.pillars.month.zhi).toBe('辛巳')
  })
})

describe('castDivination', () => {
  it('同 seed 可重現，override 改牌陣', () => {
    const engines = selectEngines('iching,tarot', 'divination')
    const a = castDivination(engines, QUESTION, { tarot: { spread: 'three' } }, OPTS)
    const b = castDivination(engines, QUESTION, { tarot: { spread: 'three' } }, OPTS)
    expect(a.readings).toEqual(b.readings)
    const tarot = a.readings.find((r) => r.engine === 'tarot')!
    expect((tarot.chart as { cards: unknown[] }).cards).toHaveLength(3)
  })
})

describe('verifyCitations', () => {
  const { readings } = castDivination(selectEngines('iching', 'divination'), QUESTION, {}, OPTS)
  const real = readings[0].facts[0].id

  it('全部存在才 ok，並列出沒用到的', () => {
    expect(verifyCitations(readings, [real])).toMatchObject({ ok: true, missing: [] })
  })
  it('引用不存在的 id 不 ok', () => {
    expect(verifyCitations(readings, [real, 'fake.id'])).toMatchObject({ ok: false, missing: ['fake.id'] })
  })
  it('一個都沒引用不 ok', () => {
    expect(verifyCitations(readings, []).ok).toBe(false)
  })
})

describe('profiles', () => {
  it('存、讀、列、刪', () => {
    const home = mkdtempSync(join(tmpdir(), 'sn-'))
    saveProfile(home, { name: '阿明', place: '台北', birth: BIRTH })
    expect(listProfiles(home)).toEqual(['阿明'])
    expect(loadProfile(home, '阿明').birth).toEqual(BIRTH)
    deleteProfile(home, '阿明')
    expect(listProfiles(home)).toEqual([])
  })
  it('拒絕路徑穿越的名稱', () => {
    expect(() => loadProfile(tmpdir(), '../etc/passwd')).toThrow('不合法')
  })
})
