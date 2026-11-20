import { describe, expect, it } from 'vitest'
import { HEXAGRAMS } from './index'
import { ICHING_TRANSLATION_IDS, ICHING_TRANSLATION_META, translateFact } from './translations'

function expectedIds(): string[] {
  const ids: string[] = []
  for (const h of HEXAGRAMS) {
    ids.push(`iching.hex.${h.name}.judgment`)
    for (const y of h.yao) ids.push(`iching.hex.${h.name}.yao.${y.position}`)
    if (h.yong) ids.push(`iching.hex.${h.name}.yong`)
  }
  return ids
}

describe('周易白話譯文', () => {
  it('共 450 筆，key 與 HEXAGRAMS 推導的 id 完全相等', () => {
    const expected = expectedIds()
    expect(expected).toHaveLength(450)
    expect(ICHING_TRANSLATION_IDS).toHaveLength(450)
    expect([...ICHING_TRANSLATION_IDS].sort()).toEqual([...expected].sort())
  })

  it('每筆非空、不含換行、長度 <= 120 字', () => {
    for (const id of expectedIds()) {
      const t = translateFact(id)
      expect(t, id).toBeTypeOf('string')
      expect(t!.trim().length, id).toBeGreaterThan(0)
      expect(t, id).not.toMatch(/[\r\n]/)
      expect([...t!].length, id).toBeLessThanOrEqual(120)
    }
  })

  it('meta.translator 為 llm', () => {
    expect(ICHING_TRANSLATION_META.translator).toBe('llm')
    expect(ICHING_TRANSLATION_META.model.length).toBeGreaterThan(0)
  })

  it('查無的 id 回傳 undefined', () => {
    expect(translateFact('iching.hex.不存在.judgment')).toBeUndefined()
    expect(translateFact('toString')).toBeUndefined()
  })
})
