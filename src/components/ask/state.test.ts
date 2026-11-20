import { describe, expect, it } from 'vitest'
import { createDivinationRequestSchema } from '@/app/api/contracts'
import { buildRequest, canBegin, initialState, reducer } from './state'
import type { State } from './state'

function filled(): State {
  return reducer(initialState, { type: 'form', patch: { text: '  今年換工作順利嗎？ ' } })
}

describe('ask reducer', () => {
  it('問題為空時不能開始', () => {
    expect(canBegin(initialState.form)).toBe(false)
    expect(reducer(initialState, { type: 'begin', seed: 's' }).phase).toBe('form')
  })

  it('開始後直接進入送出，並遞增 attempt', () => {
    const s = reducer(filled(), { type: 'begin', seed: 'seed-1' })
    expect(s.phase).toBe('submitting')
    expect(s.seed).toBe('seed-1')
    expect(s.attempt).toBe(1)
  })

  it('失敗後重試會遞增 attempt，回到提問會保留文字', () => {
    let s = reducer(filled(), { type: 'begin', seed: 'seed-1' })
    s = reducer(s, { type: 'failed', message: 'x' })
    expect(s.phase).toBe('error')
    s = reducer(s, { type: 'retry' })
    expect(s.phase).toBe('submitting')
    expect(s.attempt).toBe(2)
    s = reducer(reducer(s, { type: 'failed', message: 'y' }), { type: 'restart' })
    expect(s.phase).toBe('form')
    expect(s.form.text).toContain('今年換工作')
  })
})

describe('取消與成功', () => {
  it('等待中取消會回到提問並保留文字，其他階段不受影響', () => {
    const s = reducer(filled(), { type: 'begin', seed: 'a' })
    const back = reducer(s, { type: 'cancel' })
    expect(back.phase).toBe('form')
    expect(back.form.text).toContain('今年換工作')
    expect(reducer(back, { type: 'cancel' })).toBe(back)
  })

  it('成功後進入 done 並記下 id', () => {
    const s = reducer(reducer(filled(), { type: 'begin', seed: 'a' }), { type: 'succeeded', id: 'x' })
    expect(s.phase).toBe('done')
    expect(s.doneId).toBe('x')
  })
})

describe('buildRequest', () => {
  it('預設不帶類別與時間範圍，牌陣明確送三張，並通過 API schema', () => {
    const s = reducer(filled(), { type: 'begin', seed: 'seed-1' })
    const req = buildRequest(s)
    expect(req).toEqual({
      text: '今年換工作順利嗎？',
      seed: 'seed-1',
      rituals: { tarot: { input: { spread: 'three' } } },
    })
    expect(createDivinationRequestSchema.safeParse(req).success).toBe(true)
  })

  it('進階選項與個人檔案會帶進請求', () => {
    const s = reducer(filled(), {
      type: 'form',
      patch: {
        topic: '感情',
        timeframe: '今年',
        spread: 'celtic-cross',
        profileId: '2b0e6f0a-4c5e-4e57-9d0e-0d6f5d0f4b11',
      },
    })
    const req = buildRequest(reducer(s, { type: 'begin', seed: 'z' }))
    expect(req.topic).toBe('感情')
    expect(req.timeframe).toBe('今年')
    expect(req.rituals?.tarot?.input).toEqual({ spread: 'celtic-cross' })
    expect(req.profileId).toBeDefined()
    expect(createDivinationRequestSchema.safeParse(req).success).toBe(true)
  })
})

// Cache Components 用 Activity 保留 /ask：離開時若還停在 done，回來時跳轉 effect 會再跑一次，把人推回結果頁。
describe('離開頁面（hidden）', () => {
  const done: State = {
    ...initialState,
    phase: 'done',
    doneId: 'abc',
    attempt: 3,
    seed: 's',
    form: { ...initialState.form, text: '問題', spread: 'celtic-cross', profileId: 'p1' },
  }

  it('done 離開後回到空白表單，不再帶 doneId', () => {
    const next = reducer(done, { type: 'hidden' })
    expect(next.phase).toBe('form')
    expect(next.doneId).toBeNull()
    expect(next.form.text).toBe('')
  })

  it('保留 attempt，避免下一次送出被當成重複而略過', () => {
    expect(reducer(done, { type: 'hidden' }).attempt).toBe(3)
  })

  it('保留牌陣與個人檔案偏好', () => {
    const next = reducer(done, { type: 'hidden' })
    expect(next.form.spread).toBe('celtic-cross')
    expect(next.form.profileId).toBe('p1')
  })

  it('其他階段離開時不動（保留草稿）', () => {
    const draft: State = { ...initialState, form: { ...initialState.form, text: '草稿' } }
    expect(reducer(draft, { type: 'hidden' })).toBe(draft)
  })
})
