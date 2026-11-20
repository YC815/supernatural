import { describe, expect, it } from 'vitest'
import { Solar } from 'lunar-javascript'
import type { BirthInput, CastContext, Focus } from '@/core/types'
import { HUANGLI_TERMS, HUANGLI_XIU } from '@/data/huangli'
import { huangli, localDate } from './index'

/**
 * 對照來源：
 * [日柱] 2000-01-01 戊午日、2024-02-10 甲辰日（與 bazi 測試的日柱錨點一致，公認萬年曆）。
 * [沖煞] 通書口訣：午日沖鼠（壬子）煞北；辰日沖狗（戊戌）煞南（申子辰日煞南、寅午戌日煞北、巳酉丑日煞東、亥卯未日煞西）。
 * [建除] 通書：建除十二神自月建起建，日支與月建同為「建」日，其後依序除、滿、平、定、執、破、危、成、收、開、閉；
 *   2000-01-01 為子月（大雪 12-07～小寒 01-06）午日 → 破；2024-02-10 為寅月（立春 02-04 後）辰日 → 滿。
 * [值日星宿] 七曜與星期對應（日月火水木金土）：2000-01-01 週六 → 土曜，2024-02-10 週六 → 土曜。
 *   宿名與星宿歌取自 lunar-javascript，僅以套件輸出為準，未對照其他萬年曆。
 * [宜忌] 逐日宜忌為 lunar-javascript 內建資料，僅以套件輸出為準，未對照紙本黃曆。
 */

const focus: Focus = { topic: '事業', timeframe: '不限' }
const ctxAt = (iso: string): CastContext => ({
  rng: () => {
    throw new Error('黃曆不得使用 rng')
  },
  now: new Date(iso),
})

function input(over: Partial<BirthInput> = {}): BirthInput {
  return {
    instant: '1990-05-17T04:00:00Z',
    localCivil: '1990-05-17T12:00',
    trueSolar: '1990-05-17T12:00',
    timeKnown: true,
    latitude: 25,
    longitude: 121.5,
    timezone: 'Asia/Taipei',
    gender: 'male',
    ...over,
  }
}

describe('當地日期', () => {
  it('依 timezone 換日：UTC 16:30 在台北已是次日', () => {
    expect(localDate(new Date('2024-02-09T16:30:00Z'), 'Asia/Taipei')).toEqual({ y: 2024, m: 2, d: 10 })
    expect(localDate(new Date('2024-02-09T16:30:00Z'), 'America/Los_Angeles')).toEqual({ y: 2024, m: 2, d: 9 })
  })

  it('同一瞬間在不同時區看到不同黃曆', () => {
    const now = ctxAt('2024-02-09T16:30:00Z')
    expect(huangli.cast(input(), now).ganZhi.day).toBe('甲辰')
    expect(huangli.cast(input({ timezone: 'America/Los_Angeles' }), now).ganZhi.day).toBe('癸卯')
  })
})

describe('排盤', () => {
  it('2000-01-01：戊午日、建除「破」、土曜、沖鼠煞北', () => {
    const c = huangli.cast(input(), ctxAt('2000-01-01T04:00:00Z'))
    expect(c.date).toBe('2000-01-01')
    expect(c.ganZhi.day).toBe('戊午')
    expect(c.jianChu).toBe('破')
    expect(c.xiu.zheng).toBe('土')
    expect(c.chong).toEqual({ zhi: '子', zodiac: '鼠', ganZhi: '壬子', sha: '北' })
    expect(c.lunar).toEqual({ year: 1999, month: 11, leap: false, day: 25 })
  })

  it('2024-02-10：甲辰日、建除「滿」、土曜、沖狗煞南', () => {
    const c = huangli.cast(input(), ctxAt('2024-02-10T04:00:00Z'))
    expect(c.ganZhi).toMatchObject({ day: '甲辰', month: '丙寅' })
    expect(c.jianChu).toBe('滿')
    expect(c.xiu.zheng).toBe('土')
    expect(c.chong).toEqual({ zhi: '戌', zodiac: '狗', ganZhi: '戊戌', sha: '南' })
    expect(c.lunar).toEqual({ year: 2024, month: 1, leap: false, day: 1 })
  })

  it('值日星宿的七曜恆等於星期', () => {
    const names = '日月火水木金土'
    for (let i = 0; i < 60; i++) {
      const s = Solar.fromYmd(2026, 1, 1).next(i)
      const now = ctxAt(`${s.toYmd()}T04:00:00Z`)
      const c = huangli.cast(input(), now)
      expect(c.xiu.zheng, c.date).toBe(names[s.getWeek()])
      expect(HUANGLI_XIU[c.xiu.name]).toBeDefined()
    }
  })

  it('建除依「日支 − 月建」序，節氣當日疊神以外一律吻合', () => {
    const order = '建除滿平定執破危成收開閉'
    const zhi = '子丑寅卯辰巳午未申酉戌亥'
    let checked = 0
    for (let i = 0; i < 120; i++) {
      const s = Solar.fromYmd(2025, 3, 1).next(i)
      const c = huangli.cast(input(), ctxAt(`${s.toYmd()}T04:00:00Z`))
      const monthZhi = c.ganZhi.month[1]
      const idx = (zhi.indexOf(c.ganZhi.day[1]) - zhi.indexOf(monthZhi) + 12) % 12
      if (c.jianChu === order[idx]) checked++
    }
    // 120 天內至多有 4～5 個節氣疊神日不符
    expect(checked).toBeGreaterThanOrEqual(114)
  })

  it('宜忌用語全為繁體（對照表涵蓋套件所有用語）', () => {
    for (let i = 0; i < 400; i++) {
      const s = Solar.fromYmd(2025, 1, 1).next(i)
      const c = huangli.cast(input(), ctxAt(`${s.toYmd()}T04:00:00Z`))
      for (const t of [...c.yi, ...c.ji]) {
        expect(t, c.date).not.toMatch(/[习会饰动启坏开归扫挂养纳财问针齐诸馀订词讼进仓桥庙车无]/u)
      }
    }
    expect(Object.keys(HUANGLI_TERMS).length).toBeGreaterThan(100)
    // 「无」只是套件的空值佔位，不得出現在 yi/ji
    for (let i = 0; i < 400; i++) {
      const s = Solar.fromYmd(2025, 1, 1).next(i)
      const c = huangli.cast(input(), ctxAt(`${s.toYmd()}T04:00:00Z`))
      expect([...c.yi, ...c.ji]).not.toContain('无')
      expect([...c.yi, ...c.ji]).not.toContain('無')
    }
  })
})

describe('日支與命主', () => {
  /** 1990-05-17 12:00：庚午年 辛巳月 壬午日（套件八字；23:30 晚子時則日柱為癸未） */
  it('命主年支午、日支午：午日同支不沖；子日同時沖年支與日支', () => {
    const born = input()
    const a = huangli.cast(born, ctxAt('2000-01-01T04:00:00Z')) // 戊午日
    expect(a.ming).toMatchObject({ yearZhi: '午', dayZhi: '午' })
    expect(a.ming.clash).toEqual({ year: false, day: false })
    let zi = ''
    for (let i = 0; i < 24 && !zi; i++) {
      const s = Solar.fromYmd(2026, 3, 1).next(i)
      if (s.getLunar().getDayZhi() === '子') zi = s.toYmd()
    }
    const ziChart = huangli.cast(born, ctxAt(`${zi}T04:00:00Z`))
    expect(ziChart.ming.clash).toEqual({ year: true, day: true })
  })

  it('六合：未日與午年、午日六合', () => {
    let wei = ''
    for (let i = 0; i < 24 && !wei; i++) {
      const s = Solar.fromYmd(2026, 3, 1).next(i)
      if (s.getLunar().getDayZhi() === '未') wei = s.toYmd()
    }
    const c = huangli.cast(input(), ctxAt(`${wei}T04:00:00Z`))
    expect(c.ming.he).toEqual({ year: true, day: true })
    expect(huangli.annotate(c, focus).map((f) => f.id)).toEqual(
      expect.arrayContaining(['huangli.ming.he.year', 'huangli.ming.he.day']),
    )
  })

  it('晚子時出生的日支算次日；時辰不詳以 12:00 計', () => {
    // 1990-05-17 12:00 壬午日；23:30 晚子時日柱算次日癸未
    const late = input({ trueSolar: '1990-05-17T23:30', localCivil: '1990-05-17T23:30' })
    expect(huangli.cast(late, ctxAt('2000-01-01T04:00:00Z')).ming.dayZhi).toBe('未')
    const unknown = input({ timeKnown: false, trueSolar: '1990-05-17T23:30' })
    expect(huangli.cast(unknown, ctxAt('2000-01-01T04:00:00Z')).ming.dayZhi).toBe('午')
  })
})

describe('annotate', () => {
  it('固定出宜、忌、建除、星宿、沖煞；沖命主時加一則', () => {
    const c = huangli.cast(input(), ctxAt('2000-01-01T04:00:00Z'))
    const facts = huangli.annotate(c, focus)
    const ids = facts.map((f) => f.id)
    expect(ids.slice(0, 2)).toEqual(['huangli.yi', 'huangli.ji'])
    expect(ids).toContain('huangli.jianchu.破')
    expect(ids).toContain('huangli.chong.子')
    expect(ids.some((i) => i.startsWith('huangli.xiu.'))).toBe(true)
    expect(new Set(ids).size).toBe(ids.length)
    const xiu = facts.find((f) => f.id.startsWith('huangli.xiu.'))!
    expect(xiu.statement).toBe(c.xiu.song)
  })

  it('沖命主年支出凶斷語', () => {
    const born = input()
    // 找子日（沖午年）
    let day = ''
    for (let i = 0; i < 12; i++) {
      const s = Solar.fromYmd(2026, 3, 1).next(i)
      if (s.getLunar().getDayZhi() === '子') {
        day = s.toYmd()
        break
      }
    }
    const f = huangli.annotate(huangli.cast(born, ctxAt(`${day}T04:00:00Z`)), focus)
    const clash = f.find((x) => x.id === 'huangli.ming.clash.year')!
    expect(clash.polarity).toBe('凶')
    expect(clash.statement).toContain('沖命主年支午')
  })

  it('同樣輸入結果相同', () => {
    const a = huangli.cast(input(), ctxAt('2026-11-20T04:00:00Z'))
    expect(a).toEqual(huangli.cast(input(), ctxAt('2026-11-20T04:00:00Z')))
  })
})
