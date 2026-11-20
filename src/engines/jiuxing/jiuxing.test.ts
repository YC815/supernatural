import { describe, expect, it } from 'vitest'
import { Solar } from 'lunar-javascript'
import type { BirthInput, CastContext, Focus } from '@/core/types'
import { flyBoard, jiuxing, monthStar, womanStar, yearStar } from './index'

/**
 * 對照來源：
 * [本命星] 九星氣學通行年表：男命一白＝1900、1909、1918…（每年遞減）；1990 男一白水星、女五黃土星；
 *   2000 男九紫火星、女六白金星；2023 男四綠木星；2024 男、女皆三碧木星（11−8＝3、4+8＝12→3）。
 * [月命星] 九星氣學月盤：2024 甲辰年（辰年寅月五黃）寅月 02-04 起五黃、卯月 03-05 四綠、辰月 04-04 三碧、
 *   巳月 05-05 二黑、午月 06-05 一白、未月 07-06 九紫、申月 08-07 八白、酉月 09-07 七赤、戌月 10-08 六白、
 *   亥月 11-07 五黃、子月 12-07 四綠、丑月 2025-01-05 三碧。
 * [節氣] 紫金山天文台：2024 立春 02-04 16:27:08（北京時間）；2023 立春 02-04 10:42。
 * [飛星盤] 洛書順飛：中宮 5 時 乾6 兌7 艮8 離9 坎1 坤2 震3 巽4（即原位）。
 * 並與 lunar-javascript 內建的 getYearNineStar/getMonthNineStar（立春日換年）於非邊界日交叉比對。
 */

const focus: Focus = { topic: '事業', timeframe: '今年' }
const ctxAt = (iso: string): CastContext => ({
  rng: () => {
    throw new Error('九星不得使用 rng')
  },
  now: new Date(iso),
})

function input(trueSolar: string, gender: BirthInput['gender'] = 'male', timeKnown = true): BirthInput {
  return {
    instant: '2000-01-01T00:00:00Z',
    localCivil: trueSolar,
    trueSolar,
    timeKnown,
    latitude: 25,
    longitude: 121.5,
    timezone: 'Asia/Taipei',
    gender,
  }
}

/** 套件的 NineStar.getNumber() 實際回傳中文數字（'三'），型別宣告寫 number，這裡統一轉成數字。 */
const cnNum = (n: number | string): number => (typeof n === 'number' ? n : '一二三四五六七八九'.indexOf(n) + 1)

describe('本命星公式', () => {
  it('年表抽樣', () => {
    expect(yearStar(1900)).toBe(1)
    expect(yearStar(1990)).toBe(1)
    expect(womanStar(1990)).toBe(5)
    expect(yearStar(2000)).toBe(9)
    expect(womanStar(2000)).toBe(6)
    expect(yearStar(2023)).toBe(4)
    expect(yearStar(2024)).toBe(3)
    expect(womanStar(2024)).toBe(3)
    expect(yearStar(1899)).toBe(2)
  })

  it('逐年遞減 1、九年一輪', () => {
    for (let y = 1950; y < 2060; y++) {
      expect(yearStar(y + 1)).toBe(((yearStar(y) + 7) % 9) + 1)
    }
  })

  it('男女本命星和為 15 mod 9（即互補）', () => {
    for (let y = 1900; y < 2100; y++) {
      expect((yearStar(y) + womanStar(y)) % 9).toBe(6)
    }
  })
})

describe('月命星', () => {
  it('2024 甲辰年各月（寅月起）：5 4 3 2 1 9 8 7 6 5 4 3', () => {
    const months = '寅卯辰巳午未申酉戌亥子丑'
    const expected = [5, 4, 3, 2, 1, 9, 8, 7, 6, 5, 4, 3]
    ;[...months].forEach((m, i) => expect(monthStar('辰', m), m).toBe(expected[i]))
  })

  it('三組年支的寅月起點：子午卯酉 8、辰戌丑未 5、寅申巳亥 2', () => {
    for (const z of '子午卯酉') expect(monthStar(z, '寅')).toBe(8)
    for (const z of '辰戌丑未') expect(monthStar(z, '寅')).toBe(5)
    for (const z of '寅申巳亥') expect(monthStar(z, '寅')).toBe(2)
  })
})

describe('飛星盤', () => {
  it('中宮 5 為原位', () => {
    expect(flyBoard(5)).toEqual({ 中: 5, 乾: 6, 兌: 7, 艮: 8, 離: 9, 坎: 1, 坤: 2, 震: 3, 巽: 4 })
  })

  it('中宮 3：順飛 乾4 兌5 艮6 離7 坎8 坤9 震1 巽2', () => {
    expect(flyBoard(3)).toEqual({ 中: 3, 乾: 4, 兌: 5, 艮: 6, 離: 7, 坎: 8, 坤: 9, 震: 1, 巽: 2 })
  })

  it('每盤九宮恰好含 1–9 各一次', () => {
    for (let c = 1; c <= 9; c++) {
      expect(Object.values(flyBoard(c)).sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
    }
  })
})

describe('排盤', () => {
  const now = ctxAt('2024-06-15T04:00:00Z') // 北京 12:00，午月（06-05 起）、甲辰年

  it('1990-05-17 12:00 男：庚午年（1990）一白，月命星', () => {
    const c = jiuxing.cast(input('1990-05-17T12:00'), now)
    expect(c.birth.yearForStar).toBe(1990)
    expect(c.birth.benMing.number).toBe(1)
    // 庚午年（午年寅月八白）巳月（立夏 05-06 後）：寅月起第 3 個月，8 − 3 = 5
    expect(c.birth.yueMing.number).toBe(monthStar('午', '巳'))
    expect(c.birth.yueMing.number).toBe(5)
  })

  it('女命本命星：1990 女 → 五黃', () => {
    expect(jiuxing.cast(input('1990-05-17T12:00', 'female'), now).birth.benMing.number).toBe(5)
  })

  it('立春前後換年：2024-02-04 16:00（立春 16:27 前）屬 2023 四綠，16:30 起屬 2024 三碧', () => {
    const a = jiuxing.cast(input('2024-02-04T16:00'), now)
    expect(a.birth.yearForStar).toBe(2023)
    expect(a.birth.benMing.number).toBe(4)
    const b = jiuxing.cast(input('2024-02-04T16:30'), now)
    expect(b.birth.yearForStar).toBe(2024)
    expect(b.birth.benMing.number).toBe(3)
  })

  it('節氣前後換月：2024-02-04 16:30 起為寅月（五黃），之前為丑月（2023 癸卯年→六白）', () => {
    expect(jiuxing.cast(input('2024-02-04T16:00'), now).birth.yueMing.number).toBe(6)
    expect(jiuxing.cast(input('2024-02-04T16:30'), now).birth.yueMing.number).toBe(5)
    // 2024-03-05 驚蟄前後（10:22）：卯月四綠
    expect(jiuxing.cast(input('2024-03-05T10:00'), now).birth.yueMing.number).toBe(5)
    expect(jiuxing.cast(input('2024-03-05T10:30'), now).birth.yueMing.number).toBe(4)
  })

  it('1 月（未過立春）算前一年：2000-01-15 屬 1999 年（男 11−1999%9＝11−1＝10→1）', () => {
    const c = jiuxing.cast(input('2000-01-15T12:00'), now)
    expect(c.birth.yearForStar).toBe(1999)
    expect(c.birth.benMing.number).toBe(yearStar(1999))
  })

  it('當年盤：2024 甲辰年中宮三碧；2026 丙午年中宮一白（11−2026%9）', () => {
    const c = jiuxing.cast(input('1990-05-17T12:00'), now)
    expect(c.now.year.ganZhi).toBe('甲辰')
    expect(c.now.year.center.number).toBe(3)
    expect(c.now.year.board).toEqual(flyBoard(3))
    const c26 = jiuxing.cast(input('1990-05-17T12:00'), ctxAt('2026-11-20T04:00:00Z'))
    expect(c26.now.year.ganZhi).toBe('丙午')
    expect(c26.now.year.center.number).toBe(yearStar(2026))
    expect(c26.now.year.center.number).toBe(1)
  })

  it('當月盤與本命星落宮：2024 午月中宮一白；一白本命星在中宮 1 的盤上飛入中宮', () => {
    const c = jiuxing.cast(input('1990-05-17T12:00'), now)
    expect(c.now.month.ganZhi[1]).toBe('午')
    expect(c.now.month.center.number).toBe(1)
    // 本命一白，中宮一白 → 本命星入中宮
    expect(c.now.month.benMingPalace).toBe('中')
    // 本命一白在 2024 年盤（中宮 3）：3→中、4 乾、5 兌、6 艮、7 離、8 坎、9 坤、1 震
    expect(c.now.year.benMingPalace).toBe('震')
  })

  it('以北京時間換算 now：2024-02-04T08:30Z = 北京 16:30，已入 2024 年、寅月', () => {
    const c = jiuxing.cast(input('1990-05-17T12:00'), ctxAt('2024-02-04T08:30:00Z'))
    expect(c.now.year.ganZhi).toBe('甲辰')
    expect(c.now.month.ganZhi[1]).toBe('寅')
    const before = jiuxing.cast(input('1990-05-17T12:00'), ctxAt('2024-02-04T08:00:00Z'))
    expect(before.now.year.ganZhi).toBe('癸卯')
    expect(before.now.month.ganZhi[1]).toBe('丑')
  })

  it('與 lunar-javascript 內建九星交叉比對（遠離節氣的日子）', () => {
    for (const [y, m, d] of [[2024, 6, 15], [2025, 9, 20], [2026, 11, 20], [2027, 3, 25], [2030, 12, 25], [2033, 7, 21]] as const) {
      const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}T04:00:00Z`
      const c = jiuxing.cast(input('1990-05-17T12:00'), ctxAt(iso))
      const lunar = Solar.fromYmd(y, m, d).getLunar()
      expect(c.now.year.center.number, iso).toBe(cnNum(lunar.getYearNineStar().getNumber()))
      expect(c.now.month.center.number, iso).toBe(cnNum(lunar.getMonthNineStar().getNumber()))
    }
  })

  it('時辰不詳且生日當天立春：標記 boundaryAmbiguous', () => {
    expect(jiuxing.cast(input('2024-02-04T12:00', 'male', false), now).birth.boundaryAmbiguous).toBe(true)
    expect(jiuxing.cast(input('2024-02-10T12:00', 'male', false), now).birth.boundaryAmbiguous).toBe(false)
    expect(jiuxing.cast(input('2024-02-04T12:00', 'male', true), now).birth.boundaryAmbiguous).toBe(false)
  })
})

describe('annotate', () => {
  it('四則斷語：本命星、月命星、當年落宮、當月落宮，id 唯一', () => {
    const c = jiuxing.cast(input('1990-05-17T12:00'), ctxAt('2024-06-15T04:00:00Z'))
    const facts = jiuxing.annotate(c, focus)
    expect(facts.map((f) => f.id)).toEqual([
      'jiuxing.benming.1',
      'jiuxing.yueming.5',
      'jiuxing.year.震',
      'jiuxing.month.中',
    ])
    expect(new Set(facts.map((f) => f.id)).size).toBe(4)
    expect(facts[0].statement).toContain('坎者，水也')
    expect(facts[0].source).toContain('說卦傳')
    expect(facts[3].statement).toContain('戴九履一')
  })

  it('同樣輸入結果相同', () => {
    const a = jiuxing.cast(input('1995-08-17T14:20'), ctxAt('2026-11-20T04:00:00Z'))
    expect(a).toEqual(jiuxing.cast(input('1995-08-17T14:20'), ctxAt('2026-11-20T04:00:00Z')))
  })
})
