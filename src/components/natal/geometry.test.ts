import { describe, expect, it } from 'vitest'
import { CENTER, formatDegree, midLongitude, polar, spreadLongitudes } from './geometry'

describe('polar', () => {
  it('上升點在左、其後 90° 在下方（宮位逆時針遞增）', () => {
    const left = polar(100, 100, 50)
    expect(left.x).toBeCloseTo(CENTER - 50)
    expect(left.y).toBeCloseTo(CENTER)
    const below = polar(190, 100, 50)
    expect(below.x).toBeCloseTo(CENTER)
    expect(below.y).toBeCloseTo(CENTER + 50)
  })
})

describe('spreadLongitudes', () => {
  const gap = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b))

  it('擠在一起的星被推開到至少 minGap，且不隨機', () => {
    const input = [
      { id: 'Sun', longitude: 100 },
      { id: 'Mercury', longitude: 101 },
      { id: 'Venus', longitude: 103 },
      { id: 'Moon', longitude: 359 },
      { id: 'Mars', longitude: 1 },
    ]
    const out = spreadLongitudes(input, 9)
    expect(spreadLongitudes(input, 9)).toEqual(out)
    const ids = Object.keys(out) as (keyof typeof out)[]
    for (const a of ids) for (const b of ids) if (a < b) expect(gap(out[a], out[b])).toBeGreaterThanOrEqual(8.99)
  })

  it('本來就分開的星不動', () => {
    expect(spreadLongitudes([{ id: 'a', longitude: 10 }, { id: 'b', longitude: 200 }])).toEqual({ a: 10, b: 200 })
  })
})

describe('其他', () => {
  it('formatDegree', () => expect(formatDegree(12.5)).toBe('12°30′'))
  it('midLongitude 跨 0°', () => expect(midLongitude(350, 10)).toBeCloseTo(0))
})
