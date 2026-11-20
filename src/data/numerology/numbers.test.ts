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

  it('來源有 22 沒有 11', () => {
    expect(hasNumberText(22)).toBe(true)
    expect(hasNumberText(11)).toBe(false)
    expect(() => numberText(11)).toThrow()
  })

  it('抽樣：原文與來源（1908 初版 OCR 全文）一致', () => {
    // 對照來源：archive.org/details/philosophyofnumb00ball 第 X 章「Reading Individual Name Vibrations」
    expect(numberText(1).text.startsWith('IF your name digit is I, you stand as a foundation')).toBe(true)
    expect(numberText(3).text).toContain('vehicle of expression')
    expect(numberText(8).text).toContain('broader and stronger vibration')
  })

  it('文字中沒有殘留頁碼或斷字連字號', () => {
    for (const t of NUMBER_TEXTS) {
      expect(t.text, `數字 ${t.number}`).not.toMatch(/\(\d+\)/)
      expect(t.text, `數字 ${t.number}`).not.toMatch(/[a-z]- [a-z]/)
      expect(t.text, `數字 ${t.number}`).not.toMatch(/\s{2,}/)
    }
  })
})
