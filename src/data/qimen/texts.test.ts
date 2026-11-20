import { describe, expect, it } from 'vitest'
import { QIMEN_TEXT_KEYS, QIMEN_TEXT_META, qimenText } from './index'
import { QIMEN_TRANSLATION_IDS, QIMEN_TRANSLATION_META, translateFact } from './translations'

describe('奇門斷語資料', () => {
  it('九星、八門、八神、九星吉凶齊全', () => {
    const count = (cat: string) => QIMEN_TEXT_KEYS.filter((k) => k.startsWith(`${cat}.`)).length
    expect(count('star')).toBe(9)
    expect(count('starclass')).toBe(9)
    expect(count('door')).toBe(8)
    expect(count('god')).toBe(8)
    expect(count('pattern')).toBeGreaterThanOrEqual(19)
  })

  it('每條有原文、出處；polarity 合法；原文不含結尾句號', () => {
    for (const k of QIMEN_TEXT_KEYS) {
      const e = qimenText(k)
      expect(e.text.length).toBeGreaterThan(0)
      expect(e.source.length).toBeGreaterThan(0)
      expect([null, '吉', '凶', '平']).toContain(e.polarity)
      expect(e.text.endsWith('。')).toBe(false)
    }
    expect(() => qimenText('door.不存在')).toThrow()
  })

  it('meta 載明兩個來源的網址、版本、授權', () => {
    expect(QIMEN_TEXT_META.sources).toHaveLength(2)
    for (const s of QIMEN_TEXT_META.sources) {
      expect(s.url).toMatch(/^https:\/\/zh\.wikisource\.org\//)
      expect(s.version).toMatch(/revision \d+/)
      expect(s.license).toContain('公有領域')
    }
  })
})

describe('奇門白話譯文', () => {
  it('key 與斷語一一對應', () => {
    expect([...QIMEN_TRANSLATION_IDS].sort()).toEqual(QIMEN_TEXT_KEYS.map((k) => `qimen.${k}`).sort())
  })

  it('Fact id 帶宮位也查得到；查無回 undefined', () => {
    expect(translateFact('qimen.door.開門.p6')).toBe(translateFact('qimen.door.開門'))
    expect(translateFact('qimen.pattern.返吟')).toBeTruthy()
    expect(translateFact('qimen.door.不存在.p1')).toBeUndefined()
    expect(translateFact('meihua.tiyong.primary.比和')).toBeUndefined()
    expect(translateFact('toString')).toBeUndefined()
  })

  it('meta.translator 為 llm', () => {
    expect(QIMEN_TRANSLATION_META.translator).toBe('llm')
    expect(QIMEN_TRANSLATION_META.license.length).toBeGreaterThan(0)
  })
})
