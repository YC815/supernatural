import { describe, expect, it } from 'vitest'
import {
  BJ_META,
  BJ_PLANETS,
  BJ_SIGNS,
  BJ_TRANSLATION_META,
  DASA_TEXT,
  HOUSE_TEXT,
  MOON_SIGN_TEXT,
  NAKSHATRA_TEXT,
  PLANET_SIGN_TEXT,
  signText,
  translateJyotishFact,
  type BJText,
} from './index'

const ALL: BJText[] = [
  ...Object.values(NAKSHATRA_TEXT),
  ...Object.values(MOON_SIGN_TEXT),
  ...Object.values(PLANET_SIGN_TEXT).flatMap((t) => Object.values(t)),
  ...Object.values(HOUSE_TEXT).flatMap((h) => h.flat()),
  ...Object.values(DASA_TEXT),
]

describe('Brihat Jataka 資料', () => {
  it('出處、授權、譯者標記', () => {
    expect(BJ_META.translator).toBe('N. Chidambaram Iyer')
    expect(BJ_META.license).toMatch(/Public domain/)
    expect(BJ_TRANSLATION_META.translator).toBe('llm')
  })

  it('二十七宿、十二星座、七曜 × 十二星座、七曜 × 十二宮、七曜大運齊全', () => {
    expect(Object.keys(NAKSHATRA_TEXT)).toHaveLength(27)
    expect(Object.keys(MOON_SIGN_TEXT)).toEqual([...BJ_SIGNS])
    for (const p of BJ_PLANETS) {
      for (const s of BJ_SIGNS) expect(signText(p, s), `${p} ${s}`).toBeDefined()
      expect(HOUSE_TEXT[p]).toHaveLength(12)
      for (const texts of HOUSE_TEXT[p]) expect(texts.length).toBeGreaterThan(0)
      expect(DASA_TEXT[p].en).toMatch(new RegExp(`dasa period of (the )?${p}`))
    }
  })

  it('原文與星宿／星座對得上', () => {
    expect(NAKSHATRA_TEXT.Ashwini.en).toMatch(/asterism of Aswini/)
    expect(NAKSHATRA_TEXT.Revati.en).toMatch(/asterism of Revati/)
    for (const s of BJ_SIGNS) {
      expect(MOON_SIGN_TEXT[s].en).toMatch(new RegExp(`Moon in sign ${s === 'Sagittarius' ? 'Sagittari' : s}`))
    }
    expect(signText('Mars', 'Scorpio')).toBe(signText('Mars', 'Aries'))
    expect(signText('Venus', 'Aquarius').en).toMatch(/Venus in sign Capricorn or Aqurius/)
  })

  it('「同太陽」「同木星」的宮位帶出轉引原文', () => {
    expect(HOUSE_TEXT.Mars[3].map((x) => x.ref)).toEqual(['XX.6', 'XX.2'])
    expect(HOUSE_TEXT.Saturn[6][1].en).toMatch(/7th house/)
    expect(HOUSE_TEXT.Venus[1][1].ref).toBe('XX.7')
    expect(HOUSE_TEXT.Mercury[7][0].en).toMatch(/8th house/)
  })

  it('每段都有原文、白話與章節；沒有明顯 OCR 殘字', () => {
    for (const x of ALL) {
      expect(x.en.length).toBeGreaterThan(20)
      expect(x.zh.length).toBeGreaterThan(5)
      expect(x.ref).toMatch(/^(VIII|XVI|XVII|XVIII|XX)\.\d+$/)
      expect(x.en).not.toMatch(/[|^*{}<>]|\b(bis|bo|tho|weallb|miils|bauds)\b|\s{2}/)
    }
  })

  it('translateJyotishFact 對應 engine 的 Fact id', () => {
    expect(translateJyotishFact('jyotish.nakshatra.Moon.Rohini')).toBe(NAKSHATRA_TEXT.Rohini.zh)
    expect(translateJyotishFact('jyotish.graha.Moon.sign.Leo')).toBe(MOON_SIGN_TEXT.Leo.zh)
    expect(translateJyotishFact('jyotish.graha.Sun.sign.Pisces')).toBe(PLANET_SIGN_TEXT.Sun.Pisces.zh)
    expect(translateJyotishFact('jyotish.lagna.Aries')).toBe(MOON_SIGN_TEXT.Aries.zh)
    expect(translateJyotishFact('jyotish.graha.Mars.house.4')).toContain('太陽')
    expect(translateJyotishFact('jyotish.dasha.maha.Venus')).toBe(DASA_TEXT.Venus.zh)
    expect(translateJyotishFact('jyotish.dasha.antar.Rahu')).toBeUndefined()
    expect(translateJyotishFact('jyotish.graha.Sun.house.13')).toBeUndefined()
    expect(translateJyotishFact('jyotish.nakshatra.Moon.toString')).toBeUndefined()
    expect(translateJyotishFact('natal.house.1')).toBeUndefined()
  })
})
