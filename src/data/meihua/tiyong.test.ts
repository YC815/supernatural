import { describe, expect, it } from 'vitest'
import { TIYONG_META, TIYONG_RELATIONS, tiyongText } from './index'
import type { TiyongRelation } from './index'

// 對照來源：中文維基文庫《梅花易數》卷二「體用總訣」
// https://zh.wikisource.org/wiki/梅花易數/卷二
// 原文：「體克用，諸事吉；用克體，諸事凶。體生用，有耗失之患；用生體，有進益之喜。
//        體用比和，則百事順遂。」
const KEYS: TiyongRelation[] = ['比和', '用生體', '體生用', '用剋體', '體剋用']

describe('tiyong.json', () => {
  it('meta 欄位齊全', () => {
    for (const k of ['title', 'source', 'version', 'license', 'processing'] as const) {
      expect(TIYONG_META[k].length).toBeGreaterThan(0)
    }
  })

  it('五種關係齊全，原文非空且不含標記或結尾標點', () => {
    expect(Object.keys(TIYONG_RELATIONS).sort()).toEqual([...KEYS].sort())
    for (const k of KEYS) {
      const { text } = tiyongText(k)
      expect(text.length).toBeGreaterThan(0)
      expect(text).not.toMatch(/[{}[\]<>|=\s；。]/)
    }
  })

  it('原文與 polarity 對照（依原文字面）', () => {
    expect(tiyongText('比和')).toEqual({ text: '體用比和，則百事順遂', polarity: '吉' })
    expect(tiyongText('用生體')).toEqual({ text: '用生體，有進益之喜', polarity: '吉' })
    expect(tiyongText('體生用')).toEqual({ text: '體生用，有耗失之患', polarity: '凶' })
    expect(tiyongText('用剋體')).toEqual({ text: '用克體，諸事凶', polarity: '凶' })
    expect(tiyongText('體剋用')).toEqual({ text: '體克用，諸事吉', polarity: '吉' })
  })
})
