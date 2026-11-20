import { describe, expect, it } from 'vitest'
import { nextProfileId, pickProfileId } from './profile-pref'

describe('pickProfileId', () => {
  it('沒有檔案就不帶', () => {
    expect(pickProfileId([], 'a')).toBe('')
  })
  it('只有一份就自動選，不管上次用什麼', () => {
    expect(pickProfileId(['a'], null)).toBe('a')
    expect(pickProfileId(['a'], 'gone')).toBe('a')
  })
  it('多份時選上次用的', () => {
    expect(pickProfileId(['a', 'b'], 'b')).toBe('b')
  })
  it('多份但沒記錄或記錄已不存在就不帶', () => {
    expect(pickProfileId(['a', 'b'], null)).toBe('')
    expect(pickProfileId(['a', 'b'], 'gone')).toBe('')
  })
})

describe('nextProfileId', () => {
  it('依序切換並經過不帶入', () => {
    expect(nextProfileId(['a', 'b'], 'a')).toBe('b')
    expect(nextProfileId(['a', 'b'], 'b')).toBe('')
    expect(nextProfileId(['a', 'b'], '')).toBe('a')
  })
  it('只有一份時在帶入與不帶入之間切換', () => {
    expect(nextProfileId(['a'], 'a')).toBe('')
    expect(nextProfileId(['a'], '')).toBe('a')
  })
})
