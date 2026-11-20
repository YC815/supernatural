import { describe, expect, it } from 'vitest'
import { GENERALS, ZHI } from '@/engines/daliuren/chart'
import {
  DALIUREN_META, FANYIN_TEXT, GENERAL_TEXT, GE_TEXT, KE_TI_TEXT, LEISHEN, SEQ_TEXT, textForFactId,
} from './index'
import type { DaliurenText } from './index'
import { DALIUREN_TRANSLATIONS, DALIUREN_TRANSLATION_META, translateFact } from './translations'

const allTexts = (): DaliurenText[] => [
  ...Object.values(KE_TI_TEXT).flat(),
  FANYIN_TEXT,
  ...Object.values(GE_TEXT),
  ...Object.values(SEQ_TEXT),
  ...GENERALS.flatMap((g) => [GENERAL_TEXT[g].general, ...Object.values(GENERAL_TEXT[g].on)]),
].filter((x): x is DaliurenText => x !== null && x !== undefined)

describe('大六壬原典資料', () => {
  it('標明出處與授權', () => {
    expect(DALIUREN_META.sources.length).toBeGreaterThan(0)
    expect(DALIUREN_META.license).toContain('公有領域')
  })

  it('十二天將齊全，臨支斷語只用地支為鍵', () => {
    expect(Object.keys(GENERAL_TEXT).sort()).toEqual([...GENERALS].sort())
    for (const g of GENERALS) {
      for (const z of Object.keys(GENERAL_TEXT[g].on)) expect(ZHI).toContain(z)
    }
  })

  it('每則斷語非空且有出處', () => {
    for (const t of allTexts()) {
      expect(t.text.trim()).not.toBe('')
      expect(t.source).toMatch(/^六壬(指南|大全)·/)
    }
  })

  it('類神涵蓋所有問題分類', () => {
    expect(Object.keys(LEISHEN).sort()).toEqual(['事業', '健康', '其他', '學業', '感情', '財運'].sort())
  })

  it('textForFactId 對應各分類', () => {
    expect(textForFactId('daliuren.ke.元首.0')).toBe('象天者先喜而后忧')
    expect(textForFactId('daliuren.ke.返吟')).toBe(FANYIN_TEXT.text)
    expect(textForFactId('daliuren.ge.玄胎')).toBe(GE_TEXT.玄胎.text)
    expect(textForFactId('daliuren.seq.貴順')).toBe(SEQ_TEXT.貴順.text)
    expect(textForFactId('daliuren.jiang.螣蛇')).toBe('但见腾蛇，惊疑扰乱')
    expect(textForFactId('daliuren.jiang.貴人.丑')).toBe('升堂（丑）宜投书于公府')
    expect(textForFactId('daliuren.leishen.感情.六合.亥')).toBe('待命（亥）和同')
    expect(textForFactId('daliuren.jiang.貴人')).toBeUndefined()
    expect(textForFactId('meihua.ke.元首.0')).toBeUndefined()
  })
})

describe('白話譯文', () => {
  it('標明譯者為 llm', () => {
    expect(DALIUREN_TRANSLATION_META.translator).toBe('llm')
  })

  it('每則原文都有譯文，譯文沒有多餘的鍵', () => {
    const texts = new Set(allTexts().map((t) => t.text))
    for (const text of texts) expect(DALIUREN_TRANSLATIONS[text], text).toBeTruthy()
    for (const key of Object.keys(DALIUREN_TRANSLATIONS)) expect(texts.has(key), key).toBe(true)
  })

  it('translateFact 由 Fact id 取譯文', () => {
    expect(translateFact('daliuren.ke.元首.0')).toBe(DALIUREN_TRANSLATIONS['象天者先喜而后忧'])
    expect(translateFact('daliuren.unknown.x')).toBeUndefined()
  })
})
