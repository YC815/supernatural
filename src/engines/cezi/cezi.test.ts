import { describe, expect, it } from 'vitest'
import { createRng } from '@/core/rng'
import type { Focus, QuestionInput } from '@/core/types'
import { KANGXI_RADICALS, michaLookup, splitOf } from '@/data/cezi'
import { cezi, chartOf, firstHan, strokeWuxing } from './index'

const focus: Focus = { topic: '事業', timeframe: '不限' }
const ctx = { rng: createRng('x'), now: new Date('2026-01-01T00:00:00Z') }
const q = (text: string): QuestionInput => ({
  text,
  topic: '事業',
  timeframe: '不限',
  askedAt: '2026-01-01T00:00:00Z',
  latitude: 25,
  longitude: 121.5,
  timezone: 'Asia/Taipei',
})

describe('取字', () => {
  it('取第一個漢字，略過英數與標點', () => {
    expect(firstHan('Hello, 我該不該換工作？')).toBe('我')
    expect(firstHan('  ？？ 問')).toBe('問')
  })
  it('沒有漢字回 null，cast 不丟錯、annotate 無斷語', () => {
    const chart = cezi.cast(q('Should I quit? 123'), ctx)
    expect(chart).toEqual({ text: 'Should I quit? 123', char: null, strokes: null, radical: null, split: null, missing: [] })
    expect(cezi.annotate(chart, focus)).toEqual([])
  })
  it('空字串同樣處理', () => {
    expect(cezi.cast(q(''), ctx).char).toBeNull()
  })
})

describe('筆畫與部首', () => {
  // 對照：康熙字典筆畫、Unihan kRSUnicode（水 85、言 149、心 61、口 30、木 75、金 167）。
  // 注意：Unihan 總筆畫是現行字形，江為 6；測字沿用康熙筆畫 7。
  const cases: [string, number, number, string][] = [
    ['江', 7, 85, '水'],
    ['問', 11, 30, '口'],
    ['思', 9, 61, '心'],
    ['木', 4, 75, '木'],
    ['金', 8, 167, '金'],
    ['言', 7, 149, '言'],
  ]
  it.each(cases)('%s：%i 畫、部首 %i', (ch, strokes, rad, radChar) => {
    const c = chartOf(ch)
    expect(c.strokes?.count).toBe(strokes)
    expect(c.strokes?.source).toBe('kangxi')
    expect(c.radical?.num).toBe(rad)
    expect(c.radical?.char).toBe(radChar)
  })
  it('奇偶與五行：江 7 畫奇、金；問 11 畫奇、木', () => {
    expect(chartOf('江').strokes).toMatchObject({ parity: '奇', wuxing: '金' })
    expect(chartOf('問').strokes).toMatchObject({ parity: '奇', wuxing: '木' })
    expect(chartOf('木').strokes).toMatchObject({ parity: '偶', wuxing: '火' })
  })
  it('筆畫尾數五行：1,2 木 3,4 火 5,6 土 7,8 金 9,0 水', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(strokeWuxing).join('')).toBe('木木火火土土金金水水')
  })
  it('部首五行只收明確字形：江屬水、花屬木、問不標', () => {
    expect(chartOf('江').radical?.wuxing).toBe('水')
    expect(chartOf('花').radical?.wuxing).toBe('木')
    expect(chartOf('問').radical?.wuxing).toBeNull()
  })
  it('簡體字照所打字形算筆畫（康熙表含簡體字），拆字可借繁體', () => {
    // 對照 kangxi-strokecount：测 10 畫、測 13 畫
    expect(chartOf('测').strokes).toMatchObject({ count: 10, source: 'kangxi' })
    expect(chartOf('測').strokes).toMatchObject({ count: 13, source: 'kangxi' })
    expect(chartOf('问').split?.parts).toEqual(['門', '口'])
  })
  it('康熙表沒有的字借變體字形（叄 借 叁）', () => {
    const c = chartOf('叄')
    expect(c.strokes).toMatchObject({ source: 'kangxi', via: '叁' })
  })
  it('康熙部首表 214 項，抽查', () => {
    expect(KANGXI_RADICALS).toHaveLength(214)
    expect(KANGXI_RADICALS[0]).toBe('一')
    expect(KANGXI_RADICALS[84]).toBe('水')
    expect(KANGXI_RADICALS[213]).toBe('龠')
  })
})

describe('拆字與查無資料', () => {
  it('表裡有的字：問＝門＋口、思＝田＋心', () => {
    expect(chartOf('問').split?.parts).toEqual(['門', '口'])
    expect(splitOf('思')?.parts).toEqual(['田', '心'])
    expect(chartOf('問').missing).toEqual([])
  })
  it('表裡沒有的字只用筆畫與部首，並在 missing 標記', () => {
    const c = chartOf('龍')
    expect(c.split).toBeNull()
    expect(c.missing).toEqual(['split'])
    expect(c.strokes).not.toBeNull()
    expect(c.radical).not.toBeNull()
    const facts = cezi.annotate(c, focus)
    expect(facts.some((f) => f.id.startsWith('cezi.split.'))).toBe(false)
    expect(facts.some((f) => f.id === 'cezi.strokes.龍')).toBe(true)
  })
  it('康熙表沒有的字改用 Unihan 總筆畫（丠）', () => {
    const c = chartOf('丠')
    expect(c.strokes?.source).toBe('unihan')
    expect(c.strokes?.count).toBeGreaterThan(0)
    expect(cezi.annotate(c, focus)[0].statement).toContain('Unihan 總筆畫')
  })
  it('擴充 A 區的字不在資料表，三項全標 missing', () => {
    const c = chartOf('㐀')
    expect(c.missing).toEqual(['strokes', 'radical', 'split'])
    expect(c.strokes).toBeNull()
  })
  it('拆字表每個部件都是單一字元', () => {
    for (const ch of '問思江花鐘') {
      for (const p of splitOf(ch)?.parts ?? []) expect(Array.from(p)).toHaveLength(1)
    }
  })
})

describe('斷語（《測字秘牒》）', () => {
  it('卷三格語：鐘（簡體鍾）查得到，原文不改', () => {
    // 原文：钟（名重金瓯，荷铺而埋，千里得金）；維基文庫 revid 2008711
    const hit = michaLookup('ge', '鐘')
    expect(hit?.char).toBe('钟')
    expect(hit?.texts).toContain('名重金瓯，荷铺而埋，千里得金')
  })
  it('卷三：江（功名源远财源半空）', () => {
    const facts = cezi.annotate(chartOf('江'), focus)
    const ge = facts.find((f) => f.id === 'cezi.ge.江.1')
    expect(ge?.statement).toBe('功名源远财源半空')
    expect(ge?.source).toContain('測字秘牒')
    expect(ge?.source).toContain('卷三')
  })
  it('卷五：部件「氵」「心」的散格斷語', () => {
    const facts = cezi.annotate(chartOf('思'), focus)
    expect(facts.find((f) => f.id === 'cezi.san.心.1')?.statement).toBe('未必 愁根忧中 虑尽')
    const jiang = cezi.annotate(chartOf('江'), focus)
    expect(jiang.find((f) => f.id === 'cezi.san.氵.1')?.statement).toBe('涕泣 衍法')
  })
  it('卷四雙句格：見', () => {
    const f = cezi.annotate(chartOf('見'), focus).find((x) => x.id.startsWith('cezi.shuangju.'))
    expect(f?.statement).toContain('有容乃得宽舒')
  })
  it('Fact.id 唯一且可重現，topics 帶 focus', () => {
    for (const ch of '江問思鐘金心') {
      const a = cezi.annotate(chartOf(ch), focus)
      const b = cezi.annotate(chartOf(ch), focus)
      expect(a).toEqual(b)
      expect(new Set(a.map((f) => f.id)).size).toBe(a.length)
      expect(a.every((f) => f.topics[0] === '事業' && f.id.startsWith('cezi.'))).toBe(true)
    }
  })
  it('結構性 Fact 不帶吉凶', () => {
    const facts = cezi.annotate(chartOf('問'), focus)
    expect(facts.filter((f) => /^cezi\.(strokes|radical|split)\./.test(f.id)).every((f) => f.polarity === null)).toBe(true)
  })
})

describe('engine 基本資料', () => {
  it('id、kind、version', () => {
    expect(cezi.id).toBe('cezi')
    expect(cezi.kind).toBe('divination')
    expect(cezi.version).toBe('1.0.0')
  })
  it('cast 與 rng 無關', () => {
    const a = cezi.cast(q('問'), { rng: createRng('a'), now: ctx.now })
    const b = cezi.cast(q('問'), { rng: createRng('b'), now: ctx.now })
    expect(a).toEqual(b)
  })
})
