import { describe, expect, it } from 'vitest'
import { AUTHORITY_ZH, DEFINITION_ZH, TYPE_ZH } from '@/engines/humandesign'
import {
  CENTER_GATES,
  CENTER_IDS,
  CHANNELS,
  GATE_ORDER,
  HD_TEXT_KEYS,
  HD_TEXT_META,
  centerOfGate,
  hdText,
} from './index'

describe('人類圖結構表', () => {
  it('閘門輪 64 個閘門各出現一次', () => {
    expect(GATE_ORDER).toHaveLength(64)
    expect(new Set(GATE_ORDER)).toEqual(new Set(Array.from({ length: 64 }, (_, i) => i + 1)))
    expect(GATE_ORDER[0]).toBe(41)
  })

  it('九大中心恰好分完 64 個閘門', () => {
    const all = CENTER_IDS.flatMap((c) => CENTER_GATES[c])
    expect(all).toHaveLength(64)
    expect(new Set(all).size).toBe(64)
  })

  it('36 條通道不重複，每條連結兩個不同中心，各閘門至多屬於 3 條通道', () => {
    expect(CHANNELS).toHaveLength(36)
    expect(new Set(CHANNELS.map((c) => c.join('-'))).size).toBe(36)
    for (const [a, b] of CHANNELS) {
      expect(a).toBeLessThan(b)
      expect(centerOfGate(a)).not.toBe(centerOfGate(b))
    }
    // 閘門 10、20、34、57 構成「整合」通道群，各屬 3 條
    const count = (g: number) => CHANNELS.filter((c) => c.includes(g)).length
    for (const g of [10, 20, 34, 57]) expect(count(g)).toBe(3)
  })
})

describe('白話說明', () => {
  it('meta 標 translator: llm，並寫明非官方文本與授權', () => {
    expect(HD_TEXT_META.translator).toBe('llm')
    expect(HD_TEXT_META.source).toContain('非')
    expect(HD_TEXT_META.license.length).toBeGreaterThan(0)
  })

  it('每個類型、策略、權威、定義、中心、爻、角度都有說明', () => {
    const need = [
      ...Object.keys(TYPE_ZH).flatMap((t) => [`type.${t}`, `strategy.${t}`]),
      ...Object.keys(AUTHORITY_ZH).map((a) => `authority.${a}`),
      ...Object.keys(DEFINITION_ZH).map((d) => `definition.${d}`),
      ...CENTER_IDS.map((c) => `center.${c}`),
      ...[1, 2, 3, 4, 5, 6].map((l) => `line.${l}`),
      'angle.right',
      'angle.juxtaposition',
      'angle.left',
    ]
    for (const k of need) expect(hdText(k).length, k).toBeGreaterThan(10)
    expect(new Set(HD_TEXT_KEYS)).toEqual(new Set(need))
    expect(() => hdText('type.nope')).toThrow()
  })
})
