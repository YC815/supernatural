import { describe, expect, it } from 'vitest'
import {
  CHALDEAN_LETTERS,
  COMPOUND_TEXTS,
  NUMBER_META,
  SINGLE_TEXTS,
  compoundText,
  singleText,
} from './index'

describe('迦勒底資料', () => {
  it('meta 欄位齊全', () => {
    for (const k of ['title', 'source', 'version', 'license', 'processing'] as const) {
      expect(NUMBER_META[k].length).toBeGreaterThan(0)
    }
  })

  it('字母表 A–Z 都有值，值在 1–8（沒有 9）', () => {
    expect(Object.keys(CHALDEAN_LETTERS)).toHaveLength(26)
    for (const v of Object.values(CHALDEAN_LETTERS)) {
      expect(v).toBeGreaterThanOrEqual(1)
      expect(v).toBeLessThanOrEqual(8)
    }
  })

  it('單數 1–9 各有非空原文', () => {
    expect(SINGLE_TEXTS.map((t) => t.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    for (const t of SINGLE_TEXTS) expect(t.text.length, `數字 ${t.number}`).toBeGreaterThan(300)
  })

  it('複合數 10–52 齊全且不重複', () => {
    expect(COMPOUND_TEXTS.map((t) => t.number)).toEqual(Array.from({ length: 43 }, (_, i) => i + 10))
  })

  it('抽樣：原文與來源一致（Internet Archive OCR 全文）', () => {
    expect(singleText(1).text).toContain('stands in this symbolism')
    expect(singleText(1).text).toContain('Sun')
    expect(compoundText(10).entry.text).toContain('Wheel of Fortune')
    expect(compoundText(19).entry.text).toContain('the Sun')
    expect(compoundText(13).entry.text).toContain('He who under')
  })

  it('同義條目解到有原文的那一條，且沒有殘留頁首', () => {
    // 書中：34 同 25；44 同 26；46 同 37；52 同 43；33 同 24；42 同 24
    expect(compoundText(34).entry.number).toBe(25)
    expect(compoundText(44).entry.number).toBe(26)
    expect(compoundText(46).entry.number).toBe(37)
    expect(compoundText(52).entry.number).toBe(43)
    expect(compoundText(33).entry.number).toBe(24)
    expect(compoundText(42).entry.number).toBe(24)
    for (const t of [...SINGLE_TEXTS, ...COMPOUND_TEXTS]) {
      expect(t.text).not.toMatch(/BOOK OF NUMBERS/i)
      expect(t.text).not.toContain('¬')
    }
  })
})
