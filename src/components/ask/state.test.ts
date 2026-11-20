import { describe, expect, it } from 'vitest'
import { createDivinationRequestSchema } from '@/app/api/contracts'
import { buildRequest, initialState, reducer, tarotSkipEntry } from './state'
import type { State } from './state'

function started(): State {
  const filled = reducer(initialState, { type: 'form', patch: { text: '  今年換工作順利嗎？ ' } })
  return reducer(filled, { type: 'begin', seed: 'seed-1' })
}

describe('ask reducer', () => {
  it('問題為空時不能開始儀式', () => {
    expect(reducer(initialState, { type: 'begin', seed: 's' }).phase).toBe('form')
  })

  it('三步儀式依序完成後進入送出，跳過的不進 rituals', () => {
    let s = started()
    s = reducer(s, { type: 'done', engine: 'iching', entry: null })
    s = reducer(s, { type: 'done', engine: 'tarot', entry: tarotSkipEntry('three') })
    expect(s.phase).toBe('ritual')
    s = reducer(s, { type: 'done', engine: 'qian', entry: { chart: { lot: 1 }, clickTimes: [1] } })
    expect(s.phase).toBe('submitting')
    expect(Object.keys(s.rituals).sort()).toEqual(['qian', 'tarot'])
  })

  it('不是目前這一步的回報會被忽略', () => {
    const s = reducer(started(), { type: 'done', engine: 'qian', entry: null })
    expect(s.step).toBe(0)
  })

  it('失敗後重試會遞增 attempt', () => {
    let s = started()
    s = reducer(s, { type: 'failed', message: 'x' })
    const before = s.attempt
    s = reducer(s, { type: 'retry' })
    expect(s.phase).toBe('submitting')
    expect(s.attempt).toBe(before + 1)
  })
})

describe('buildRequest', () => {
  it('自動判斷時不帶 topic／timeframe，且符合後端契約', () => {
    const req = buildRequest(started())
    expect(req.text).toBe('今年換工作順利嗎？')
    expect(req.topic).toBeUndefined()
    expect(req.timeframe).toBeUndefined()
    expect(createDivinationRequestSchema.safeParse(req).success).toBe(true)
  })

  it('手選的類別、時間範圍與儀式都帶出去', () => {
    let s = reducer(started(), { type: 'form', patch: { topic: '感情', timeframe: '今年' } })
    s = reducer(s, { type: 'done', engine: 'iching', entry: { chart: {}, clickTimes: [1, 2] } })
    const req = buildRequest(s)
    expect(req).toMatchObject({ topic: '感情', timeframe: '今年', seed: 'seed-1' })
    expect(req.rituals?.iching?.clickTimes).toEqual([1, 2])
  })
})
