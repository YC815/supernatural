import { describe, expect, it } from 'vitest'
import type { CastContext, Focus, QuestionInput } from '@/core/types'
import { hexagramByName } from '@/data/iching'
import { tiyongText } from '@/data/meihua'
import { chartFromNumbers, hourBranchIndex, meihua, tiyongRelation } from './index'

/**
 * 測試對照來源：
 * - 《梅花易數》卷一「年月日時起例」「觀梅占」「牡丹占」：
 *   https://zh.wikisource.org/wiki/梅花易數/卷一
 * - 先天八卦數 乾1 兌2 離3 震4 巽5 坎6 艮7 坤8；五行 乾兌金、離火、震巽木、坎水、艮坤土。
 * - 農曆日期對照：香港天文台農曆日期 API（與 lunar-javascript 為不同來源）
 *   https://data.weather.gov.hk/weatherAPI/opendata/lunardate.php?date=YYYYMMDD
 *   · 20240210 → 甲辰年正月初一
 *   · 20250128 → 甲辰年十二月廿九
 *   · 20250129 → 乙巳年正月初一
 *   · 20230401 → 癸卯年閏二月十一
 * - 地支序 子1 丑2 寅3 卯4 辰5 巳6 午7 未8 申9 酉10 戌11 亥12。
 * - 卦象由上下卦對照通行本《周易》（文王卦序）。
 */

// 排盤不使用 rng 與 now；傳會爆的 rng 與離譜的 now 證明沒碰它們。
const ctx: CastContext = {
  rng: () => {
    throw new Error('梅花易數不得使用 ctx.rng')
  },
  now: new Date(0),
}

const focus: Focus = { topic: '事業', timeframe: '不限' }

function ask(askedAt: string, timezone = 'Asia/Taipei'): QuestionInput {
  return { text: '測試', topic: '事業', timeframe: '不限', askedAt, latitude: 25, longitude: 121.5, timezone }
}

const names = (c: ReturnType<typeof chartFromNumbers>) => [c.primary.name, c.mutual.name, c.changed.name]

describe('hourBranchIndex', () => {
  it('23 點起算子時；22 點為亥時', () => {
    // 子時 23:00–00:59、丑 01–02:59 … 亥 21–22:59
    expect(hourBranchIndex(23)).toBe(1)
    expect(hourBranchIndex(0)).toBe(1)
    expect(hourBranchIndex(1)).toBe(2)
    expect(hourBranchIndex(2)).toBe(2)
    expect(hourBranchIndex(12)).toBe(7) // 午時 11–12:59
    expect(hourBranchIndex(16)).toBe(9) // 申時 15–16:59
    expect(hourBranchIndex(22)).toBe(12)
  })
})

describe('tiyongRelation（五行生剋表）', () => {
  it('以體卦為基準的五種關係', () => {
    expect(tiyongRelation('乾', '兌')).toBe('比和') // 金金
    expect(tiyongRelation('艮', '乾')).toBe('體生用') // 土生金
    expect(tiyongRelation('兌', '坎')).toBe('體生用') // 金生水
    expect(tiyongRelation('兌', '震')).toBe('體剋用') // 金克木
    expect(tiyongRelation('艮', '坎')).toBe('體剋用') // 土克水
    expect(tiyongRelation('兌', '離')).toBe('用剋體') // 火克金
    expect(tiyongRelation('艮', '震')).toBe('用剋體') // 木克土
    expect(tiyongRelation('兌', '艮')).toBe('用生體') // 土生金
    expect(tiyongRelation('離', '巽')).toBe('用生體') // 木生火
  })

  it('八卦兩兩共 64 組都落在五種關係內，且與反向關係互為鏡像', () => {
    const all = ['乾', '兌', '離', '震', '巽', '坎', '艮', '坤'] as const
    const mirror = { 比和: '比和', 用生體: '體生用', 體生用: '用生體', 用剋體: '體剋用', 體剋用: '用剋體' } as const
    for (const a of all) {
      for (const b of all) {
        expect(tiyongRelation(b, a)).toBe(mirror[tiyongRelation(a, b)])
      }
    }
  })
})

describe('chartFromNumbers（數 → 卦）', () => {
  it('《梅花易數》觀梅占：辰年十二月十七日申時 → 澤火革，初爻動，互乾巽，變澤山咸', () => {
    // 原書：辰年五數、十二月十二數、十七日十七數，共三十四，除四八三十二餘二為兌（上卦）；
    // 加申時九數共四十三，五八除四十餘三為離（下卦）；四十三以六除，六七四十二餘一為動爻。
    const c = chartFromNumbers({ year: 5, month: 12, day: 17, hour: 9 })
    expect([c.upper, c.lower, c.moving]).toEqual(['兌', '離', 1])
    expect(names(c)).toEqual(['革', '姤', '咸']) // 互卦下巽、上乾 = 天風姤
    expect(c.primary.number).toBe(49)
    expect(c.changed.number).toBe(31)
    // 體用：動爻在下卦（離）→ 離為用、兌為體
    expect([c.ti, c.yong]).toEqual(['兌', '離'])
    // 原書：兌金為體，離火克之；互乾兌金、巽木；變艮土生體
    expect(c.relations).toEqual([
      { scope: '本卦', other: '離', relation: '用剋體' },
      { scope: '互卦上', other: '乾', relation: '比和' },
      { scope: '互卦下', other: '巽', relation: '體剋用' },
      { scope: '變卦', other: '艮', relation: '用生體' },
    ])
  })

  it('《梅花易數》牡丹占：巳年三月十六日卯時 → 天風姤，五爻動，變火風鼎，互重乾', () => {
    // 原書：巳年六數、三月三數、十六日十六數，共二十五，餘一為乾（上卦）；
    // 加卯時四數共二十九，餘五為巽（下卦）；二十九以六除餘五為動爻。
    const c = chartFromNumbers({ year: 6, month: 3, day: 16, hour: 4 })
    expect([c.upper, c.lower, c.moving]).toEqual(['乾', '巽', 5])
    expect(names(c)).toEqual(['姤', '乾', '鼎'])
    // 動爻在上卦（乾）→ 乾為用、巽為體（原書：巽木為體，乾金克之）
    expect([c.ti, c.yong]).toEqual(['巽', '乾'])
    expect(c.relations[0]).toEqual({ scope: '本卦', other: '乾', relation: '用剋體' })
    expect(c.relations[1]).toEqual({ scope: '互卦上', other: '乾', relation: '用剋體' })
    expect(c.relations[2]).toEqual({ scope: '互卦下', other: '乾', relation: '用剋體' })
    // 變卦中由用卦變出的卦：乾 → 離（上卦），離火為木所生
    expect(c.relations[3]).toEqual({ scope: '變卦', other: '離', relation: '體生用' })
  })

  it('餘 0 邊界：(年+月+日)=24、加時=32 皆整除 8 → 上下皆坤；動爻 32 mod 6 = 2', () => {
    // 12+4+8 = 24 → 24 mod 8 = 0 → 作 8（坤）；24+8 = 32 → mod 8 = 0 → 坤；32 mod 6 = 2
    const c = chartFromNumbers({ year: 12, month: 4, day: 8, hour: 8 })
    expect([c.upper, c.lower, c.moving]).toEqual(['坤', '坤', 2])
    // 坤為地；互卦無陽爻仍為坤；動爻 2 變 → 下卦成坎 = 地水師
    expect(names(c)).toEqual(['坤', '坤', '師'])
    expect([c.ti, c.yong]).toEqual(['坤', '坤'])
    expect(c.relations.map((r) => r.relation)).toEqual(['比和', '比和', '比和', '體剋用'])
  })

  it('餘 0 邊界：總數 36 整除 6 → 動爻作 6（上爻）', () => {
    // 12+8+8 = 28 → mod 8 = 4 震（上）；28+8 = 36 → mod 8 = 4 震（下）；36 mod 6 = 0 → 6
    const c = chartFromNumbers({ year: 12, month: 8, day: 8, hour: 8 })
    expect([c.upper, c.lower, c.moving]).toEqual(['震', '震', 6])
    // 震為雷 [1,0,0,1,0,0]：互卦二三四=[0,0,1] 艮、三四五=[0,1,0] 坎 → 水山蹇；
    // 上爻陰陽互換 → 上卦成離 = 火雷噬嗑
    expect(names(c)).toEqual(['震', '蹇', '噬嗑'])
    // 動爻在上卦 → 上震為用、下震為體
    expect([c.ti, c.yong]).toEqual(['震', '震'])
    expect(c.relations).toEqual([
      { scope: '本卦', other: '震', relation: '比和' },
      { scope: '互卦上', other: '坎', relation: '用生體' },
      { scope: '互卦下', other: '艮', relation: '體剋用' },
      { scope: '變卦', other: '離', relation: '體生用' },
    ])
  })

  it('餘 0 邊界：總數恰為 8 → 坤（原書：如得八數整，即坤卦）', () => {
    // 1+2+3 = 6；6+2 = 8 → 8 mod 8 = 0 → 作 8
    const c = chartFromNumbers({ year: 1, month: 2, day: 3, hour: 2 })
    expect([c.upper, c.lower, c.moving]).toEqual(['坎', '坤', 2])
    // 上卦 6 = 坎；下卦 8 = 坤；8 mod 6 = 2
    expect(c.primary.name).toBe('比')
  })
})

describe('meihua.cast（時間起卦）', () => {
  it('引擎標記', () => {
    expect(meihua.id).toBe('meihua')
    expect(meihua.kind).toBe('divination')
    expect(meihua.version).toBe('1.0.0')
    expect(meihua.school).toEqual({
      method: '年月日時起卦',
      numbers: '先天八卦數',
      calendar: '農曆，年取地支',
      tiyong: '動爻所在為用卦',
    })
  })

  it('2024-02-10 12:00（台北）：甲辰年正月初一午時 → 山水蒙，二爻動，互地雷復，變山地剝', () => {
    // 萬年曆／香港天文台：2024-02-10 = 甲辰年正月初一；12 點為午時（11–13）。
    // 年辰=5、月=1、日=1、時午=7
    // 上卦 = (5+1+1)=7 → 艮；下卦 = (7+7)=14 mod 8 = 6 → 坎；動爻 = 14 mod 6 = 2
    // 山水蒙 lines [0,1,0,0,0,1]：互 二三四=[1,0,0] 震、三四五=[0,0,0] 坤 → 地雷復；
    // 二爻陽變陰 → [0,0,0,0,0,1] = 山地剝。動爻在下卦（坎）→ 坎為用、艮為體。
    const c = meihua.cast(ask('2024-02-10T04:00:00Z'), ctx)
    expect(c.numbers).toEqual({ year: 5, month: 1, day: 1, hour: 7 })
    expect(c.lunar).toBe('二〇二四年正月初一')
    expect([c.upper, c.lower, c.moving]).toEqual(['艮', '坎', 2])
    expect(c.primary).toEqual({ number: 4, name: '蒙' })
    expect(c.mutual).toEqual({ number: 24, name: '復' })
    expect(c.changed).toEqual({ number: 23, name: '剝' })
    expect([c.ti, c.yong]).toEqual(['艮', '坎'])
    // 艮土：坎水（土克水）、互上坤土（比和）、互下震木（木克土）、變坤土（比和）
    expect(c.relations).toEqual([
      { scope: '本卦', other: '坎', relation: '體剋用' },
      { scope: '互卦上', other: '坤', relation: '比和' },
      { scope: '互卦下', other: '震', relation: '用剋體' },
      { scope: '變卦', other: '坤', relation: '比和' },
    ])
  })

  it('2023-04-01 10:00（台北）：癸卯年閏二月十一，閏月照該月數 → 天山遯，五爻動', () => {
    // 香港天文台：2023-04-01 = 癸卯年閏二月十一；10 點為巳時（9–11）。
    // 年卯=4、月=2（閏二月照 2）、日=11、時巳=6
    // 上卦 = 17 mod 8 = 1 乾；下卦 = 23 mod 8 = 7 艮；動爻 = 23 mod 6 = 5
    // 天山遯 lines [0,0,1,1,1,1]：互 二三四=[0,1,1] 巽、三四五=[1,1,1] 乾 → 天風姤；
    // 五爻陽變陰 → 上卦成離 = 火山旅。動爻在上卦（乾）→ 乾為用、艮為體。
    const c = meihua.cast(ask('2023-04-01T02:00:00Z'), ctx)
    expect(c.numbers).toEqual({ year: 4, month: 2, day: 11, hour: 6 })
    expect(c.lunar).toContain('二月十一')
    expect([c.upper, c.lower, c.moving]).toEqual(['乾', '艮', 5])
    expect(names(c)).toEqual(['遯', '姤', '旅'])
    expect([c.ti, c.yong]).toEqual(['艮', '乾'])
    expect(c.relations).toEqual([
      { scope: '本卦', other: '乾', relation: '體生用' }, // 土生金
      { scope: '互卦上', other: '乾', relation: '體生用' },
      { scope: '互卦下', other: '巽', relation: '用剋體' }, // 木克土
      { scope: '變卦', other: '離', relation: '用生體' }, // 火生土
    ])
  })

  it('時區換日：同一瞬間 2025-01-28T16:30Z，台北已是乙巳年正月初一，洛杉磯仍是甲辰年臘月廿九', () => {
    // 台北 UTC+8 → 2025-01-29 00:30，香港天文台：乙巳年正月初一；00 點為子時（數 1）。
    // 年巳=6、月=1、日=1、時=1：上卦 8 mod 8 = 0 → 坤；下卦 9 mod 8 = 1 → 乾；動爻 9 mod 6 = 3
    const taipei = meihua.cast(ask('2025-01-28T16:30:00Z', 'Asia/Taipei'), ctx)
    expect(taipei.numbers).toEqual({ year: 6, month: 1, day: 1, hour: 1 })
    expect([taipei.upper, taipei.lower, taipei.moving]).toEqual(['坤', '乾', 3])
    expect(taipei.primary.name).toBe('泰')

    // 洛杉磯 UTC-8 → 2025-01-28 08:30，香港天文台：甲辰年十二月廿九；8 點為辰時（7–9，數 5）。
    // 年辰=5、月=12、日=29、時=5：上卦 46 mod 8 = 6 → 坎；下卦 51 mod 8 = 3 → 離；動爻 51 mod 6 = 3
    const la = meihua.cast(ask('2025-01-28T16:30:00Z', 'America/Los_Angeles'), ctx)
    expect(la.numbers).toEqual({ year: 5, month: 12, day: 29, hour: 5 })
    expect([la.upper, la.lower, la.moving]).toEqual(['坎', '離', 3])
    expect(la.primary.name).toBe('既濟')
  })

  it('23 點起算子時：台北 2025-01-28 23:30 為子時（數 1），日期仍是臘月廿九不換日', () => {
    // 15:30Z = 台北 23:30。年辰=5、月=12、日=29、時子=1
    // 上卦 46 mod 8 = 6 坎；下卦 47 mod 8 = 7 艮；動爻 47 mod 6 = 5 → 水山蹇
    const c = meihua.cast(ask('2025-01-28T15:30:00Z'), ctx)
    expect(c.numbers).toEqual({ year: 5, month: 12, day: 29, hour: 1 })
    expect([c.upper, c.lower, c.moving]).toEqual(['坎', '艮', 5])
    expect(c.primary.name).toBe('蹇')
  })

  it('22:59 仍為亥時（數 12）', () => {
    // 14:59Z = 台北 22:59。時亥=12：上卦 46 mod 8 = 6 坎；下卦 58 mod 8 = 2 兌；動爻 58 mod 6 = 4
    const c = meihua.cast(ask('2025-01-28T14:59:00Z'), ctx)
    expect(c.numbers.hour).toBe(12)
    expect([c.upper, c.lower, c.moving]).toEqual(['坎', '兌', 4])
  })

  it('不依賴 ctx.rng 與 ctx.now：換 ctx 結果相同', () => {
    const q = ask('2024-02-10T04:00:00Z')
    const a = meihua.cast(q, ctx)
    const b = meihua.cast(q, { rng: () => 0.5, now: new Date('2000-01-01T00:00:00Z') })
    expect(a).toEqual(b)
  })

  it('askedAt 不是有效時間就丟錯', () => {
    expect(() => meihua.cast(ask('不是時間'), ctx)).toThrow()
  })
})

describe('meihua.annotate', () => {
  const chart = meihua.cast(ask('2024-02-10T04:00:00Z'), ctx)
  const facts = meihua.annotate(chart, focus)

  it('四筆體用加一筆本卦動爻爻辭，id 唯一', () => {
    expect(facts).toHaveLength(5)
    expect(new Set(facts.map((f) => f.id)).size).toBe(5)
  })

  it('體用 Fact：id、原文、出處、polarity 取自資料檔', () => {
    expect(facts.slice(0, 4).map((f) => f.id)).toEqual([
      'meihua.tiyong.primary.體剋用',
      'meihua.tiyong.mutual-upper.比和',
      'meihua.tiyong.mutual-lower.用剋體',
      'meihua.tiyong.changed.比和',
    ])
    for (const [i, rel] of chart.relations.entries()) {
      const entry = tiyongText(rel.relation)
      expect(facts[i].statement).toBe(entry.text)
      expect(facts[i].polarity).toBe(entry.polarity)
      expect(facts[i].source).toBe('梅花易數·體用總訣')
      expect(facts[i].topics).toEqual([focus.topic])
    }
  })

  it('動爻爻辭 Fact：蒙卦二爻', () => {
    const yao = hexagramByName('蒙').yao[1]
    expect(facts[4]).toEqual({
      id: 'meihua.hex.蒙.yao.2',
      statement: yao.text,
      source: `周易·蒙卦·${yao.label}`,
      polarity: null,
      topics: [focus.topic],
    })
    expect(yao.label).toBe('九二')
  })

  it('八卦兩兩組合的 id 都唯一（比和重複時靠 scope 區分）', () => {
    const c = chartFromNumbers({ year: 12, month: 4, day: 8, hour: 8 }) // 坤坤，三筆比和
    const f = meihua.annotate({ ...c, lunar: '' }, focus)
    expect(new Set(f.map((x) => x.id)).size).toBe(f.length)
  })
})
