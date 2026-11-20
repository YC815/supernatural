import { describe, expect, it } from 'vitest'
import { TREE_MONTHS, dayIndex, rangeLength, treeMonthOf } from './index'

describe('樹曆資料', () => {
  it('13 棵樹加 1 個無樹日，id 不重複', () => {
    expect(TREE_MONTHS).toHaveLength(14)
    expect(TREE_MONTHS.filter((t) => t.tree !== null)).toHaveLength(13)
    expect(new Set(TREE_MONTHS.map((t) => t.id)).size).toBe(14)
  })

  it('每個樹月 28 天，無樹日 1 天（共 365；2/29 另計）', () => {
    for (const t of TREE_MONTHS) {
      // 梣樹 2/18–3/17 以閏年序號算是 29 天，是因 2/29 在內
      const expected = t.tree === null ? 1 : t.id === 'ash' ? 29 : 28
      expect(rangeLength(t), t.id).toBe(expected)
    }
    expect(TREE_MONTHS.reduce((s, t) => s + rangeLength(t), 0)).toBe(366)
  })

  it('全年 366 天每天恰好屬於一個樹月（含 2/29）', () => {
    const days = new Set<string>()
    const mdays = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    mdays.forEach((n, i) => {
      for (let d = 1; d <= n; d++) {
        const k = `${String(i + 1).padStart(2, '0')}${String(d).padStart(2, '0')}`
        const hits = TREE_MONTHS.filter((t) => t.ranges.some(([a, b]) => k >= a && k <= b))
        expect(hits, k).toHaveLength(1)
        days.add(k)
      }
    })
    expect(days.size).toBe(366)
  })

  it('抽樣：對照公開樹曆表（Graves 十三月樹曆，如 Wikipedia「Celtic tree calendar」所列）', () => {
    // Birch 12/24–1/20、Rowan 1/21–2/17、Ash 2/18–3/17、Elder 11/25–12/22
    expect(treeMonthOf('1224').id).toBe('birch')
    expect(treeMonthOf('0120').id).toBe('birch')
    expect(treeMonthOf('0121').id).toBe('rowan')
    expect(treeMonthOf('0217').id).toBe('rowan')
    expect(treeMonthOf('0218').id).toBe('ash')
    expect(treeMonthOf('0317').id).toBe('ash')
    expect(treeMonthOf('0318').id).toBe('alder')
    expect(treeMonthOf('1125').id).toBe('elder')
    expect(treeMonthOf('1222').id).toBe('elder')
    expect(treeMonthOf('1223').id).toBe('yule')
  })

  it('dayIndex 閏年序號', () => {
    expect(dayIndex('0101')).toBe(1)
    expect(dayIndex('0229')).toBe(60)
    expect(dayIndex('1231')).toBe(366)
  })

  it('白話欄位標 llm，歐甘名稱 13 個俱全', () => {
    for (const t of TREE_MONTHS) {
      expect(t.translator).toBe('llm')
      expect(t.meaning.length).toBeGreaterThan(20)
    }
    expect(TREE_MONTHS.filter((t) => t.ogham).map((t) => t.ogham)).toEqual([
      'Beith', 'Luis', 'Nion', 'Fearn', 'Saille', 'Huath', 'Duir', 'Tinne', 'Coll', 'Muin', 'Gort', 'Ngetal', 'Ruis',
    ])
  })
})
