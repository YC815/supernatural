import { describe, expect, it } from 'vitest'
import { CAUDA_STATEMENT, FIGURES, GEOMANCY_META, HOUSE_MEANINGS } from './index'

describe('土占資料', () => {
  it('meta 註明出處、版本、授權', () => {
    expect(GEOMANCY_META.source).toContain('wikisource')
    expect(GEOMANCY_META.version).toContain('1655')
    expect(GEOMANCY_META.license).toContain('公有領域')
  })
  it('十二宮所主齊全且依序', () => {
    expect(HOUSE_MEANINGS).toHaveLength(12)
    HOUSE_MEANINGS.forEach((m) => expect(m).toMatch(/^The (first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)\b/))
    expect(HOUSE_MEANINGS[0]).toMatch(/^The first House/)
    expect(HOUSE_MEANINGS[11]).toMatch(/^The twelfth House/)
  })
  it('Cauda 原文一句', () => {
    expect(CAUDA_STATEMENT).toMatch(/^Dragons tail\. Cauda Draconis/)
  })
  it('每象有 nature 原句，行星兩象共用', () => {
    for (const f of FIGURES) expect(f.nature.length).toBeGreaterThan(20)
    expect(FIGURES.find((f) => f.id === 'puer')?.nature).toBe(FIGURES.find((f) => f.id === 'rubeus')?.nature)
  })
  it('元素各 4 象', () => {
    for (const el of ['火', '風', '水', '土']) expect(FIGURES.filter((f) => f.element === el)).toHaveLength(4)
  })
})
