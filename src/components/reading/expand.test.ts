import { describe, expect, it } from 'vitest'
import { canonKey, engineOfFact, expandForCite, withOpen } from './expand'

describe('expand', () => {
  it('withOpen 不改動原本的 Set', () => {
    const a = new Set<string>()
    const b = withOpen(a, 'iching', true)
    expect(a.size).toBe(0)
    expect(b.has('iching')).toBe(true)
    expect(withOpen(b, 'iching', false).has('iching')).toBe(false)
  })

  it('引用會同時展開卡片與原典層', () => {
    const next = expandForCite(new Set(['tarot']), 'iching')
    expect([...next].sort()).toEqual(['iching', canonKey('iching'), 'tarot'].sort())
  })

  it('由 fact id 找出所屬的 engine', () => {
    const readings = [
      { engine: 'iching', facts: [{ id: 'iching.hex.1' }] },
      { engine: 'qian', facts: [{ id: 'qian.lot.3' }] },
    ]
    expect(engineOfFact(readings, 'qian.lot.3')).toBe('qian')
    expect(engineOfFact(readings, 'nope')).toBeNull()
  })
})
