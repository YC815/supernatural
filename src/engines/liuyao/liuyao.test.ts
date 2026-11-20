import { describe, expect, it } from 'vitest'
import { createRng } from '@/core/rng'
import type { CastContext, Focus, QuestionInput, Topic } from '@/core/types'
import { hexagramByName } from '@/data/iching'
import { PALACES } from '@/data/liuyao'
import type { Gan, LineValue, LiuyaoCalendar, LiuyaoChart, Zhi } from './index'
import { assess, calendarOf, chartFromThrows, chartFromValues, liuyao, xunkongOf } from './index'

/**
 * 測試對照來源（中文維基文庫，擷取於 2026-11-20）：
 * - 《增刪卜易》八宮圖第三「八卦各宮全圖」（revid 2100341）：
 *   https://zh.wikisource.org/wiki/增刪卜易/3/八卦各宮全圖
 *   下方 GONG_TABLE 為該圖逐卦抄錄（初爻→上爻，六親＋地支＋五行，世應標記）。
 *   錄入錯字依上下文更正：「辰士」「戌士」→土（乾、解、隨、泰）、兌上爻「來土」→未土、升四爻「妻則」→妻財、
 *   明夷四爻「五上」→丑土、困初爻「卯木」→寅木（坎內卦納寅，同宮其他卦與納甲歌皆同）；卦名「遁、旣濟、顧、無妄」→ iching 寫法「遯、既濟、頤、无妄」。
 * - 《增刪卜易》卷一（revid 2572918）https://zh.wikisource.org/wiki/增刪卜易
 *   · 篇首「起六神訣」「旬空計算法」
 *   · 「亥月己丑日占將來有官否。得兌化訟卦」「辰月戊子日占父何日歸得乾之夬」
 *     「午月癸卯日占後遇功名」（艮之觀）「卯月壬辰日占候文書…得山火賁卦」「酉月丙辰日占子病。得地風升」
 *   · 八宮圖第三問答：六沖卦為八純卦與无妄、大壯共十卦
 *   · 六合章第十九（https://zh.wikisource.org/wiki/增刪卜易/19）：否、泰、旅、賁為六合卦
 * - 日柱對照：2000-01-01 為戊午日、屬丙子月（小寒前），萬年曆通行值。
 */

const GONG_TABLE: Record<string, string> = {
  乾: '子孫子水 妻財寅木 父母辰土應 官鬼午火 兄弟申金 父母戌土世',
  姤: '父母丑土世 子孫亥水 兄弟酉金 官鬼午火應 兄弟申金 父母戌土',
  遯: '父母辰土 官鬼午火世 兄弟申金 官鬼午火 兄弟申金應 父母戌土',
  否: '父母未土 官鬼巳火 妻財卯木世 官鬼午火 兄弟申金 父母戌土應',
  觀: '父母未土應 官鬼巳火 妻財卯木 父母未土世 官鬼巳火 妻財卯木',
  剝: '父母未土 官鬼巳火應 妻財卯木 父母戌土 子孫子水世 妻財寅木',
  晉: '父母未土應 官鬼巳火 妻財卯木 兄弟酉金世 父母未土 官鬼巳火',
  大有: '子孫子水 妻財寅木 父母辰土世 兄弟酉金 父母未土 官鬼巳火應',
  兌: '官鬼巳火 妻財卯木 父母丑土應 子孫亥水 兄弟酉金 父母未土世',
  困: '妻財寅木世 父母辰土 官鬼午火 子孫亥水應 兄弟酉金 父母未土',
  萃: '父母未土 官鬼巳火世 妻財卯木 子孫亥水 兄弟酉金應 父母未土',
  咸: '父母辰土 官鬼午火 兄弟申金世 子孫亥水 兄弟酉金 父母未土應',
  蹇: '父母辰土應 官鬼午火 兄弟申金 兄弟申金世 父母戌土 子孫子水',
  謙: '父母辰土 官鬼午火應 兄弟申金 父母丑土 子孫亥水世 兄弟酉金',
  小過: '父母辰土應 官鬼午火 兄弟申金 官鬼午火世 兄弟申金 父母戌土',
  歸妹: '官鬼巳火 妻財卯木 父母丑土世 官鬼午火 兄弟申金 父母戌土應',
  離: '父母卯木 子孫丑土 官鬼亥水應 妻財酉金 子孫未土 兄弟巳火世',
  旅: '子孫辰土世 兄弟午火 妻財申金 妻財酉金應 子孫未土 兄弟巳火',
  鼎: '子孫丑土 官鬼亥水世 妻財酉金 妻財酉金 子孫未土應 兄弟巳火',
  未濟: '父母寅木 子孫辰土 兄弟午火世 妻財酉金 子孫未土 兄弟巳火應',
  蒙: '父母寅木應 子孫辰土 兄弟午火 子孫戌土世 官鬼子水 父母寅木',
  渙: '父母寅木 子孫辰土應 兄弟午火 子孫未土 兄弟巳火世 父母卯木',
  訟: '父母寅木應 子孫辰土 兄弟午火 兄弟午火世 妻財申金 子孫戌土',
  同人: '父母卯木 子孫丑土 官鬼亥水世 兄弟午火 妻財申金 子孫戌土應',
  震: '父母子水 兄弟寅木 妻財辰土應 子孫午火 官鬼申金 妻財戌土世',
  豫: '妻財未土世 子孫巳火 兄弟卯木 子孫午火應 官鬼申金 妻財戌土',
  解: '兄弟寅木 妻財辰土世 子孫午火 子孫午火 官鬼申金應 妻財戌土',
  恆: '妻財丑土 父母亥水 官鬼酉金世 子孫午火 官鬼申金 妻財戌土應',
  升: '妻財丑土應 父母亥水 官鬼酉金 妻財丑土世 父母亥水 官鬼酉金',
  井: '妻財丑土 父母亥水應 官鬼酉金 官鬼申金 妻財戌土世 父母子水',
  大過: '妻財丑土應 父母亥水 官鬼酉金 父母亥水世 官鬼酉金 妻財未土',
  隨: '父母子水 兄弟寅木 妻財辰土世 父母亥水 官鬼酉金 妻財未土應',
  巽: '妻財丑土 父母亥水 官鬼酉金應 妻財未土 子孫巳火 兄弟卯木世',
  小畜: '父母子水世 兄弟寅木 妻財辰土 妻財未土應 子孫巳火 兄弟卯木',
  家人: '兄弟卯木 妻財丑土世 父母亥水 妻財未土 子孫巳火應 兄弟卯木',
  益: '父母子水 兄弟寅木 妻財辰土世 妻財未土 子孫巳火 兄弟卯木應',
  无妄: '父母子水應 兄弟寅木 妻財辰土 子孫午火世 官鬼申金 妻財戌土',
  噬嗑: '父母子水 兄弟寅木應 妻財辰土 官鬼酉金 妻財未土世 子孫巳火',
  頤: '父母子水應 兄弟寅木 妻財辰土 妻財戌土世 父母子水 兄弟寅木',
  蠱: '妻財丑土 父母亥水 官鬼酉金世 妻財戌土 父母子水 兄弟寅木應',
  坎: '子孫寅木 官鬼辰土 妻財午火應 父母申金 官鬼戌土 兄弟子水世',
  節: '妻財巳火世 子孫卯木 官鬼丑土 父母申金應 官鬼戌土 兄弟子水',
  屯: '兄弟子水 子孫寅木世 官鬼辰土 父母申金 官鬼戌土應 兄弟子水',
  既濟: '子孫卯木 官鬼丑土 兄弟亥水世 父母申金 官鬼戌土 兄弟子水應',
  革: '子孫卯木應 官鬼丑土 兄弟亥水 兄弟亥水世 父母酉金 官鬼未土',
  豐: '子孫卯木 官鬼丑土應 兄弟亥水 妻財午火 父母申金世 官鬼戌土',
  明夷: '子孫卯木應 官鬼丑土 兄弟亥水 官鬼丑土世 兄弟亥水 父母酉金',
  師: '子孫寅木 官鬼辰土 妻財午火世 官鬼丑土 兄弟亥水 父母酉金應',
  艮: '兄弟辰土 父母午火 子孫申金應 兄弟戌土 妻財子水 官鬼寅木世',
  賁: '官鬼卯木世 兄弟丑土 妻財亥水 兄弟戌土應 妻財子水 官鬼寅木',
  大畜: '妻財子水 官鬼寅木世 兄弟辰土 兄弟戌土 妻財子水應 官鬼寅木',
  損: '父母巳火 官鬼卯木 兄弟丑土世 兄弟戌土 妻財子水 官鬼寅木應',
  睽: '父母巳火應 官鬼卯木 兄弟丑土 子孫酉金世 兄弟未土 父母巳火',
  履: '父母巳火 官鬼卯木應 兄弟丑土 父母午火 子孫申金世 兄弟戌土',
  中孚: '父母巳火應 官鬼卯木 兄弟丑土 兄弟未土世 父母巳火 官鬼卯木',
  漸: '兄弟辰土 父母午火 子孫申金世 兄弟未土 父母巳火 官鬼卯木應',
  坤: '兄弟未土 父母巳火 官鬼卯木應 兄弟丑土 妻財亥水 子孫酉金世',
  復: '妻財子水世 官鬼寅木 兄弟辰土 兄弟丑土應 妻財亥水 子孫酉金',
  臨: '父母巳火 官鬼卯木世 兄弟丑土 兄弟丑土 妻財亥水應 子孫酉金',
  泰: '妻財子水 官鬼寅木 兄弟辰土世 兄弟丑土 妻財亥水 子孫酉金應',
  大壯: '妻財子水應 官鬼寅木 兄弟辰土 父母午火世 子孫申金 兄弟戌土',
  夬: '妻財子水 官鬼寅木應 兄弟辰土 妻財亥水 子孫酉金世 兄弟未土',
  需: '妻財子水應 官鬼寅木 兄弟辰土 子孫申金世 兄弟戌土 妻財子水',
  比: '兄弟未土 父母巳火 官鬼卯木世 子孫申金 兄弟戌土 妻財子水應',
}

function cal(monthZhi: Zhi, dayGan: Gan, dayZhi: Zhi): LiuyaoCalendar {
  return { local: '', monthGan: '甲', monthZhi, dayGan, dayZhi, xunkong: xunkongOf(dayGan, dayZhi) }
}

/** 由卦名與動爻位排盤。 */
function chartOf(name: string, moving: number[], calendar: LiuyaoCalendar): LiuyaoChart {
  const values = hexagramByName(name).lines.map((yy, i): LineValue => {
    const m = moving.includes(i + 1)
    return yy === 1 ? (m ? 9 : 7) : m ? 6 : 8
  })
  return chartFromValues(values, calendar)
}

/** 盤面轉成與 GONG_TABLE 相同格式。 */
function render(chart: LiuyaoChart): string {
  return chart.lines
    .map((l) => `${l.liuqin}${l.zhi}${l.wuxing}${l.shi ? '世' : l.ying ? '應' : ''}`)
    .join(' ')
}

const anyCal = cal('寅', '甲', '子')

describe('八宮納甲、六親、世應：對照《增刪卜易》八卦各宮全圖', () => {
  it('64 卦全數吻合', () => {
    expect(Object.keys(GONG_TABLE)).toHaveLength(64)
    for (const [name, expected] of Object.entries(GONG_TABLE)) {
      expect(render(chartOf(name, [], anyCal)), name).toBe(expected)
    }
  })

  it('八宮表 64 卦不重複，且與「初爻起逐爻變、遊魂返四、歸魂內卦復原」的推法一致', () => {
    const all = Object.values(PALACES).flat()
    expect(new Set(all).size).toBe(64)
    for (const members of Object.values(PALACES)) {
      const lines = [...hexagramByName(members[0]).lines]
      const flip = (i: number) => (lines[i] = (1 - lines[i]) as 0 | 1)
      const derived = [members[0]]
      for (let i = 0; i < 5; i++) {
        flip(i)
        derived.push(hexagramByName(members[i + 1]).name)
        expect(hexagramByName(members[i + 1]).lines, members[i + 1]).toEqual(lines)
      }
      flip(3)
      expect(hexagramByName(members[6]).lines, members[6]).toEqual(lines)
      flip(0)
      flip(1)
      flip(2)
      expect(hexagramByName(members[7]).lines, members[7]).toEqual(lines)
    }
  })

  it('六沖卦十個、六合卦八個', () => {
    const all = Object.values(PALACES).flat()
    const chong = all.filter((n) => chartOf(n, [], anyCal).liuchong).sort()
    expect(chong).toEqual(['乾', '坎', '艮', '震', '巽', '離', '坤', '兌', '无妄', '大壯'].sort())
    const he = all.filter((n) => chartOf(n, [], anyCal).liuhe).sort()
    // 增刪卜易六合章舉否、泰、旅、賁；其餘為「內外六爻自相和合」推得
    expect(he).toEqual(['否', '泰', '旅', '賁', '豫', '復', '節', '困'].sort())
  })
})

describe('旬空、六神', () => {
  it('旬空計算法：六旬', () => {
    expect(xunkongOf('甲', '子')).toEqual(['戌', '亥'])
    expect(xunkongOf('甲', '戌')).toEqual(['申', '酉'])
    expect(xunkongOf('己', '丑')).toEqual(['午', '未']) // 甲申旬
    expect(xunkongOf('癸', '卯')).toEqual(['辰', '巳']) // 甲午旬
    expect(xunkongOf('丙', '辰')).toEqual(['子', '丑']) // 甲寅旬
    expect(xunkongOf('癸', '亥')).toEqual(['子', '丑']) // 甲寅旬末
  })

  it('起六神訣：依日干起初爻', () => {
    const start: [Gan, string][] = [
      ['甲', '青龍'], ['乙', '青龍'], ['丙', '朱雀'], ['丁', '朱雀'], ['戊', '勾陳'],
      ['己', '螣蛇'], ['庚', '白虎'], ['辛', '白虎'], ['壬', '玄武'], ['癸', '玄武'],
    ]
    for (const [gan, shen] of start) {
      expect(chartOf('乾', [], cal('寅', gan, '子')).lines[0].liushen).toBe(shen)
    }
    expect(chartOf('乾', [], cal('寅', '己', '丑')).lines.map((l) => l.liushen)).toEqual([
      '螣蛇', '白虎', '玄武', '青龍', '朱雀', '勾陳',
    ])
  })
})

describe('《增刪卜易》卦例', () => {
  it('亥月己丑日，兌化訟：初、上爻動；世未土旬空、化戌土進神；官巳火月破', () => {
    const c = chartOf('兌', [1, 6], cal('亥', '己', '丑'))
    expect(render(c)).toBe(GONG_TABLE['兌'])
    expect(c.changed?.name).toBe('訟')
    expect(c.lines.map((l) => l.gan).join('')).toBe('丁丁丁丁丁丁')
    const top = c.lines[5]
    expect([top.liuqin, top.zhi, top.shi, top.empty]).toEqual(['父母', '未', true, true])
    expect(top.changed).toMatchObject({ liuqin: '父母', zhi: '戌', transform: '化進' })
    expect(c.lines[0].changed).toMatchObject({ liuqin: '妻財', zhi: '寅' })
    expect(c.lines.map((l) => l.liushen)).toEqual(['螣蛇', '白虎', '玄武', '青龍', '朱雀', '勾陳'])
    expect(c.calendar.xunkong).toEqual(['午', '未'])
    const gui = assess(c, '官鬼')
    expect([gui.position, gui.month, gui.moving]).toEqual([1, '月破', true])
    // 原文「官動而生世」：巳火生未土
    expect(assess(c, '世爻').helped).toContain('動爻生:1')
  })

  it('辰月戊子日，乾之夬：世戌土月破、化未土旬空（化退）', () => {
    const c = chartOf('乾', [6], cal('辰', '戊', '子'))
    expect(c.changed?.name).toBe('夬')
    const top = c.lines[5]
    expect([top.liuqin, top.zhi, top.gan, top.shi]).toEqual(['父母', '戌', '壬', true])
    expect(top.changed).toMatchObject({ liuqin: '父母', zhi: '未', empty: true, transform: '化退' })
    expect(c.lines[0].liushen).toBe('勾陳')
    expect(top.liushen).toBe('朱雀') // 原文「朱雀臨父動而持世」
    const fu = assess(c, '父母')
    expect([fu.position, fu.month]).toEqual([6, '月破'])
  })

  it('午月癸卯日，艮之觀：子水財月破化巳火旬空；申金子孫動剋寅木世', () => {
    const c = chartOf('艮', [3, 5], cal('午', '癸', '卯'))
    expect(render(c)).toBe(GONG_TABLE['艮'])
    expect(c.changed?.name).toBe('觀')
    expect(c.calendar.xunkong).toEqual(['辰', '巳'])
    expect(c.lines[4].changed).toMatchObject({ liuqin: '父母', zhi: '巳', empty: true })
    expect(c.lines[2].changed).toMatchObject({ liuqin: '官鬼', zhi: '卯' })
    expect(assess(c, '妻財')).toMatchObject({ position: 5, month: '月破', changedEmpty: true })
    expect(assess(c, '世爻').hurt).toContain('動爻剋:3')
    expect(c.lines.map((l) => l.liushen)).toEqual(['玄武', '青龍', '朱雀', '勾陳', '螣蛇', '白虎'])
  })

  it('卯月壬辰日，山火賁：父母不上卦，午火伏於二爻丑土下，旬空；子孫申金伏三爻', () => {
    const c = chartOf('賁', [], cal('卯', '壬', '辰'))
    expect(render(c)).toBe(GONG_TABLE['賁'])
    expect(c.lines[1].hidden).toMatchObject({ liuqin: '父母', zhi: '午' })
    expect(c.lines.filter((l) => l.hidden).map((l) => l.position)).toEqual([2, 3]) // 另缺子孫申金伏三爻
    expect(assess(c, '父母')).toMatchObject({ hidden: true, position: 2, zhi: '午', empty: true })
  })

  it('酉月丙辰日，地風升：子孫午火伏於四爻丑土（世、旬空）下 → 伏於空下', () => {
    const c = chartOf('升', [], cal('酉', '丙', '辰'))
    expect(c.lines[3].hidden).toMatchObject({ liuqin: '子孫', zhi: '午' })
    expect(c.lines[3].empty).toBe(true)
    const ids = liuyao.annotate(c, { topic: '健康', timeframe: '不限' }).map((f) => f.id)
    expect(ids).toContain('liuyao.yongshen.子孫.伏藏')
    expect(ids).toContain('liuyao.yongshen.子孫.伏於空下')
    expect(ids).toContain('liuyao.topic.健康.子伏')
  })
})

describe('calendarOf（askedAt 依 timezone）', () => {
  it('2000-01-01 午間台北：戊午日、子月，旬空子丑', () => {
    const c = calendarOf('2000-01-01T04:00:00Z', 'Asia/Taipei')
    expect([c.dayGan, c.dayZhi, c.monthZhi]).toEqual(['戊', '午', '子'])
    expect(c.xunkong).toEqual(['子', '丑'])
    expect(c.local).toBe('2000-01-01 12:00')
  })

  it('日辰以 0 時換日：23:30 仍為當日，跨 0 時才換', () => {
    const late = calendarOf('2000-01-01T15:30:00Z', 'Asia/Taipei')
    expect([late.dayGan, late.dayZhi]).toEqual(['戊', '午'])
    const next = calendarOf('2000-01-01T16:30:00Z', 'Asia/Taipei')
    expect([next.dayGan, next.dayZhi]).toEqual(['己', '未'])
  })

  it('同一瞬間在不同時區可落在不同日', () => {
    expect(calendarOf('2000-01-01T16:30:00Z', 'Europe/London').dayZhi).toBe('午')
  })

  it('交小寒後月建轉丑', () => {
    expect(calendarOf('2000-01-10T04:00:00Z', 'Asia/Taipei').monthZhi).toBe('丑')
  })
})

describe('cast / chartFromThrows', () => {
  const input: QuestionInput = {
    text: '測試', topic: '事業', timeframe: '不限', askedAt: '2000-01-01T04:00:00Z',
    latitude: 25, longitude: 121.5, timezone: 'Asia/Taipei',
  }
  const ctx = (seed: string): CastContext => ({ rng: createRng(seed), now: new Date(0) })

  it('同 seed 可重現；擲錢 18 次決定 6 爻', () => {
    const a = liuyao.cast(input, ctx('seed-1'))
    const b = liuyao.cast(input, ctx('seed-1'))
    expect(a).toEqual(b)
    expect(a.tosses).toHaveLength(6)
    expect(chartFromThrows(a.tosses, a.calendar)).toEqual(a)
  })

  it('三錢：背 3 字 2，和為 6 老陰動、9 老陽動', () => {
    const c = chartFromThrows(
      [[2, 2, 2], [3, 3, 3], [2, 2, 3], [2, 3, 3], [3, 3, 3], [2, 2, 2]],
      cal('寅', '甲', '子'),
    )
    expect(c.lines.map((l) => l.value)).toEqual([6, 9, 7, 8, 9, 6])
    expect(c.lines.map((l) => l.moving)).toEqual([true, true, false, false, true, true])
    expect(c.changed).not.toBeNull()
  })

  it('不使用 ctx.now', () => {
    const a = liuyao.cast(input, { rng: createRng('x'), now: new Date(0) })
    const b = liuyao.cast(input, { rng: createRng('x'), now: new Date(9e12) })
    expect(a).toEqual(b)
  })
})

describe('annotate', () => {
  const topics: Topic[] = ['感情', '事業', '財運', '健康', '學業', '其他']

  it('Fact id 唯一、以 liuyao. 開頭，原文非空；遍歷 64 卦 × 部分動爻組合 × 各主題', () => {
    const cals = [cal('亥', '己', '丑'), cal('午', '癸', '卯'), cal('辰', '戊', '子'), cal('寅', '庚', '申')]
    const movingSets = [[], [1], [3, 5], [1, 2, 3, 4, 5, 6], [2, 6]]
    for (const name of Object.values(PALACES).flat()) {
      for (const moving of movingSets) {
        for (const calendar of cals) {
          const c = chartOf(name, moving, calendar)
          for (const topic of topics) {
            const facts = liuyao.annotate(c, { topic, timeframe: '不限' })
            const ids = facts.map((f) => f.id)
            expect(new Set(ids).size, `${name} ${moving} ${topic}`).toBe(ids.length)
            for (const f of facts) {
              expect(f.id.startsWith('liuyao.')).toBe(true)
              expect(f.statement.length).toBeGreaterThan(0)
              expect(f.topics).toEqual([topic])
            }
          }
        }
      }
    }
  })

  it('兌化訟問事業：官鬼月破受傷、世動、內外競發；感情取妻財與官鬼', () => {
    const c = chartOf('兌', [1, 6], cal('亥', '己', '丑'))
    const career: Focus = { topic: '事業', timeframe: '不限' }
    const ids = liuyao.annotate(c, career).map((f) => f.id)
    expect(ids[0]).toBe('liuyao.hex.兌.judgment')
    expect(ids).toEqual(
      expect.arrayContaining([
        'liuyao.yongshen.官鬼.受傷',
        'liuyao.yongshen.官鬼.月日剋',
        'liuyao.yongshen.官鬼.本義',
        'liuyao.shiying.世動',
        'liuyao.gua.內外競發',
      ]),
    )
    const love = liuyao.annotate(c, { topic: '感情', timeframe: '不限' }).map((f) => f.id)
    expect(love.some((id) => id.startsWith('liuyao.yongshen.妻財.'))).toBe(true)
    expect(love.some((id) => id.startsWith('liuyao.yongshen.官鬼.'))).toBe(true)
  })

  it('乾之夬問其他（用世爻）：月破受傷、化退', () => {
    const c = chartOf('乾', [6], cal('辰', '戊', '子'))
    const facts = liuyao.annotate(c, { topic: '其他', timeframe: '不限' })
    const byId = new Map(facts.map((f) => [f.id, f]))
    expect(byId.get('liuyao.yongshen.世爻.受傷')).toMatchObject({
      statement: '用神有氣無他故，所作皆成。主象徒存更被傷，凡謀不遂。',
      source: '黃金策·總斷千金賦',
      polarity: '凶',
    })
    expect(byId.has('liuyao.yongshen.世爻.化退')).toBe(true)
    expect(byId.has('liuyao.yongshen.世爻.本義')).toBe(false)
  })

  it('六沖卦問學業、感情各取對應專章', () => {
    const c = chartOf('乾', [], cal('寅', '甲', '子'))
    expect(liuyao.annotate(c, { topic: '學業', timeframe: '不限' }).map((f) => f.id)).toContain('liuyao.topic.學業.六沖')
    expect(liuyao.annotate(c, { topic: '感情', timeframe: '不限' }).map((f) => f.id)).toContain('liuyao.topic.感情.六沖')
  })
})
