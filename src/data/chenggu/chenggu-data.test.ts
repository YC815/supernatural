import { describe, expect, it } from 'vitest'
import { CHENGGU_POEMS, CHENGGU_POEM_META, CHENGGU_WEIGHTS, chengguPoem, hasChengguPoem } from './index'
import { CHENGGU_TRANSLATION_IDS, translateFact } from './translations'

describe('稱骨資料', () => {
  it('meta 齊全', () => {
    for (const k of ['title', 'source', 'version', 'license', 'processing'] as const) {
      expect(CHENGGU_POEM_META[k].length).toBeGreaterThan(0)
    }
  })

  it('二兩一錢至七兩二錢共 52 段，各為四句', () => {
    expect(CHENGGU_POEMS).toHaveLength(52)
    for (let w = 21; w <= 72; w++) {
      expect(hasChengguPoem(w), String(w)).toBe(true)
      expect(chengguPoem(w).poem.split('，')).toHaveLength(4)
    }
    expect(hasChengguPoem(20)).toBe(false)
    expect(() => chengguPoem(73)).toThrow()
  })

  it('抽樣歌訣', () => {
    expect(chengguPoem(21).poem.startsWith('短命非業謂大空')).toBe(true)
    expect(chengguPoem(39).poem).toContain('獨自成家福不輕')
    expect(chengguPoem(71).poem).toContain('公侯卿相')
  })

  it('骨重表尺寸與已知極值', () => {
    expect(Object.keys(CHENGGU_WEIGHTS.year)).toHaveLength(60)
    expect(CHENGGU_WEIGHTS.month).toHaveLength(12)
    expect(CHENGGU_WEIGHTS.day).toHaveLength(30)
    expect(CHENGGU_WEIGHTS.hour).toHaveLength(12)
    // 最輕：己巳 5 + 五月 5 + 初一 5 + 丑 6 = 2.1 兩
    expect(Math.min(...Object.values(CHENGGU_WEIGHTS.year))).toBe(5)
    expect(Math.min(...CHENGGU_WEIGHTS.month) + 5 + 5 + 6).toBe(21)
  })

  it('白話譯文涵蓋全部歌訣', () => {
    expect(CHENGGU_TRANSLATION_IDS).toHaveLength(52)
    for (const p of CHENGGU_POEMS) expect(translateFact(`chenggu.weight.${p.weight}`)).toBeTruthy()
    expect(translateFact('chenggu.weight.1')).toBeUndefined()
  })
})
