import { describe, expect, it } from 'vitest'
import { QIAN_LOTS, QIAN_META, lotByNumber } from './index'

describe('觀音一百籤資料', () => {
  it('共 100 首，籤號 1..100 連續且唯一', () => {
    expect(QIAN_LOTS).toHaveLength(100)
    expect(QIAN_LOTS.map((l) => l.number)).toEqual(Array.from({ length: 100 }, (_, i) => i + 1))
  })

  it('每首籤詩四句、非空', () => {
    for (const l of QIAN_LOTS) {
      expect(l.poem, `第${l.number}籤`).toHaveLength(4)
      for (const line of l.poem) expect(line.length, `第${l.number}籤`).toBeGreaterThan(0)
    }
  })

  it('meta 寫明來源與授權狀態', () => {
    expect(QIAN_META.source).toContain('chance.org.tw')
    expect(QIAN_META.license).toContain('無授權聲明')
  })

  it('lotByNumber 取得對應籤，越界回 undefined', () => {
    expect(lotByNumber(1)?.number).toBe(1)
    expect(lotByNumber(100)?.number).toBe(100)
    expect(lotByNumber(0)).toBeUndefined()
    expect(lotByNumber(101)).toBeUndefined()
  })

  // 第二來源：https://www.masterseanchan.com/guanyin-oracle/lot-<n>/（2026-11-20 抓取，另一套籤本）
  // 該站文字與本資料「詩曰一／詩曰二」兩版逐句比對；期望值為實際抓到的字，不是手打。
  const SECOND_SOURCE: { n: number; ref: string[]; matchedLines: number; fullyEqualAlt: boolean }[] = [
    { n: 1, ref: ['開天闢地作良緣', '吉日良時萬物全', '若得此籤非小可', '人行忠正帝王宣'], matchedLines: 4, fullyEqualAlt: true },
    { n: 10, ref: ['石藏無價玉和珍', '只管他鄉外客尋', '宛似持燈更觅火', '不如收拾枉勞心'], matchedLines: 3, fullyEqualAlt: false },
    { n: 45, ref: ['溫柔自古勝剛強', '積善之門大吉昌', '若是有人知理分', '七星高照沐恩光'], matchedLines: 2, fullyEqualAlt: false },
    { n: 62, ref: ['晨昏傳道達天庭', '求神拜佛己降靈', '若得貴人來指引', '紅日東升照滿門'], matchedLines: 0, fullyEqualAlt: false },
    { n: 97, ref: ['當風點燭空威風', '恍惚做事洞裏蟲', '幸得貴人來指引', '此時成就好聲名'], matchedLines: 0, fullyEqualAlt: false },
  ]

  it.each(SECOND_SOURCE)('第二來源抽查：第 $n 籤逐句相符 $matchedLines 句', ({ n, ref, matchedLines, fullyEqualAlt }) => {
    const lot = lotByNumber(n)!
    const versions = [lot.poem, lot.poemAlt ?? []]
    const matched = ref.filter((line, i) => versions.some((v) => v[i] === line)).length
    expect(matched).toBe(matchedLines)
    expect(lot.poemAlt?.join('') === ref.join('')).toBe(fullyEqualAlt)
  })
})
