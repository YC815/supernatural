import { describe, expect, it } from 'vitest'
import { NUMBER_META, NUMBER_TEXTS, hasNumberText, numberText } from './index'

describe('數字含義資料', () => {
  it('meta 欄位齊全', () => {
    for (const k of ['title', 'source', 'version', 'license', 'processing'] as const) {
      expect(NUMBER_META[k].length).toBeGreaterThan(0)
    }
  })

  it('1–9 各有一段非空原文，且數字不重複', () => {
    for (let n = 1; n <= 9; n++) {
      expect(numberText(n).text.trim().length, `數字 ${n}`).toBeGreaterThan(100)
    }
    const nums = NUMBER_TEXTS.map((t) => t.number)
    expect(new Set(nums).size).toBe(nums.length)
  })

  it('來源另有 11、22', () => {
    expect(hasNumberText(11)).toBe(true)
    expect(hasNumberText(22)).toBe(true)
    expect(hasNumberText(10)).toBe(false)
    expect(() => numberText(10)).toThrow()
  })

  it('每條不超過 1500 字元', () => {
    for (const t of NUMBER_TEXTS) expect(t.text.length, `數字 ${t.number}`).toBeLessThanOrEqual(1500)
  })

  it('抽樣：原文與來源（Internet Archive OCR 全文）一致', () => {
    // 對照來源：archive.org/details/howtoattainsucce00ball 第 II 章 Numbers in Detail
    expect(numberText(1).text.startsWith('No. I indicates a strong nature')).toBe(true)
    expect(numberText(6).text).toContain('Six days shalt thou labor')
    expect(numberText(7).text.startsWith('No. 7 is a closed number.')).toBe(true)
    expect(numberText(22).text).toContain('greatest philanthropists')
  })

  it('文字中沒有殘留頁碼或斷字連字號', () => {
    for (const t of NUMBER_TEXTS) {
      expect(t.text, `數字 ${t.number}`).not.toMatch(/\(\d+\)/)
      expect(t.text, `數字 ${t.number}`).not.toMatch(/[a-z]- [a-z]/)
      expect(t.text, `數字 ${t.number}`).not.toMatch(/ {2,}/)
    }
  })
})
