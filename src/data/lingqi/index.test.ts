import { describe, expect, it } from 'vitest'
import { LINGQI_HEXAGRAMS, LINGQI_META, hexagramByCounts, hexagramByNumber } from './index'

/** 對照來源：維基文庫《靈棋經》，卦序 1–64 三組皆有、65–80 無下、81–96 無上、97–112 無中、113–124 單組、125 全無。 */
describe('靈棋經資料', () => {
  it('125 卦、卦序連續、三組棋數組合各出現一次', () => {
    expect(LINGQI_HEXAGRAMS).toHaveLength(125)
    LINGQI_HEXAGRAMS.forEach((h, i) => expect(h.number).toBe(i + 1))
    expect(new Set(LINGQI_HEXAGRAMS.map((h) => `${h.up}${h.mid}${h.down}`)).size).toBe(125)
    for (let u = 0; u <= 4; u++)
      for (let m = 0; m <= 4; m++)
        for (let d = 0; d <= 4; d++) expect(hexagramByCounts(u, m, d)).toBeDefined()
  })

  it('每卦都有卦名、象曰、詩曰；除第 125 卦外都有象與屬性', () => {
    for (const h of LINGQI_HEXAGRAMS) {
      expect(h.name, String(h.number)).not.toBe('')
      expect(h.xiang, String(h.number)).not.toBe('')
      expect(h.shi, String(h.number)).not.toBe('')
      if (h.number !== 125) {
        expect(h.image).not.toBe('')
        expect(h.attribute).not.toBe('')
      }
    }
  })

  it('已知卦象', () => {
    expect(hexagramByNumber(1)).toMatchObject({ name: '大通卦', up: 1, mid: 1, down: 1 })
    expect(hexagramByNumber(64)).toMatchObject({ up: 4, mid: 4, down: 4, key: '四上四中四下' })
    expect(hexagramByCounts(4, 0, 4)?.name).toBe('口舌卦')
    expect(hexagramByCounts(0, 0, 0)?.number).toBe(125)
    expect(hexagramByNumber(126)).toBeUndefined()
  })

  it('meta 標明出處與授權', () => {
    expect(LINGQI_META.source).toContain('wikisource')
    expect(LINGQI_META.license).toContain('公有領域')
  })
})
