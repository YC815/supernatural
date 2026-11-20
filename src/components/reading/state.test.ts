import { describe, expect, it } from 'vitest'
import type { DivinationDetailResponse } from '@/app/api/contracts'
import type { Reading } from '@/core/types'
import { isDivinationEngine } from './engines'
import { initialState, integrationSlot, readyToIntegrate, reducer } from './state'

const reading = (engine: Reading['engine']): Reading => ({
  engine,
  version: '1',
  school: {},
  input: {},
  seed: 's',
  castAt: '2026-01-01T00:00:00.000Z',
  chart: {},
  facts: [],
})

const detail = (engines: Reading['engine'][]): DivinationDetailResponse => ({
  id: 'x',
  profileId: null,
  profileName: null,
  question: {
    text: 'q',
    topic: '其他',
    timeframe: '不限',
    askedAt: '2026-01-01T00:00:00.000Z',
    latitude: 0,
    longitude: 0,
    timezone: 'Asia/Taipei',
  },
  seed: 's',
  understanding: null,
  ritual: null,
  readings: engines.map(reading),
  failures: [],
  interpretations: { iching: { verdict: 'v', points: [] } } as unknown as DivinationDetailResponse['interpretations'],
  integration: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  followups: [],
})

const stage1 = { verdict: 'v', points: [] }

describe('reading state', () => {
  it('已存的解讀不重打，沒有的標 idle', () => {
    const s = reducer(initialState, { type: 'loaded', data: detail(['iching', 'meihua']) })
    expect(s.interp.iching?.status).toBe('done')
    expect(s.interp.meihua?.status).toBe('idle')
  })

  it('看事 engine 都解讀完才進總整合；命盤不算', () => {
    let s = reducer(initialState, { type: 'loaded', data: detail(['iching', 'meihua', 'bazi']) })
    expect(readyToIntegrate(s, isDivinationEngine)).toBe(false)
    s = reducer(s, { type: 'interp-done', engine: 'meihua', data: stage1 })
    expect(readyToIntegrate(s, isDivinationEngine)).toBe(true)
  })

  it('503 變成 unavailable，其他錯誤才是 error', () => {
    let s = reducer(initialState, { type: 'loaded', data: detail(['meihua', 'tarot']) })
    s = reducer(s, { type: 'interp-failed', engine: 'meihua', status: 503, message: 'x' })
    s = reducer(s, { type: 'interp-failed', engine: 'tarot', status: 500, message: 'y' })
    expect(s.interp.meihua?.status).toBe('unavailable')
    expect(s.interp.tarot?.status).toBe('error')
  })
})

describe('integrationSlot', () => {
  it('任何一套解讀回報沒設定 LLM，總整合就視為 unavailable，不再顯示等待', () => {
    let s = reducer(initialState, { type: 'loaded', data: detail(['iching', 'tarot']) })
    expect(integrationSlot(s).status).toBe('idle')
    s = reducer(s, { type: 'interp-failed', engine: 'tarot', status: 503, message: 'no llm' })
    expect(integrationSlot(s).status).toBe('unavailable')
  })

  it('已存檔的總整合照常顯示', () => {
    const data = { ...detail(['iching', 'tarot']), integration: { consensus: [], conflicts: [], answer: [], advice: [] } }
    let s = reducer(initialState, { type: 'loaded', data: data as unknown as DivinationDetailResponse })
    s = reducer(s, { type: 'interp-failed', engine: 'tarot', status: 503, message: 'no llm' })
    expect(integrationSlot(s).status).toBe('done')
  })
})
