import { describe, expect, it } from 'vitest'
import { createRng, newSeed } from './rng'

describe('createRng', () => {
  it('同一個 seed 產生同一串數字', () => {
    const a = createRng('abc')
    const b = createRng('abc')
    expect(Array.from({ length: 5 }, a)).toEqual(Array.from({ length: 5 }, b))
  })

  it('不同 seed 產生不同數字', () => {
    expect(createRng('abc')()).not.toBe(createRng('abd')())
  })

  it('輸出落在 [0, 1)', () => {
    const rng = createRng(newSeed())
    for (let i = 0; i < 1000; i++) {
      const x = rng()
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThan(1)
    }
  })
})
