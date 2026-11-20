import { describe, expect, it } from 'vitest'
import { PLANETS, SIGN_RULER, TOPIC_HOUSE, computeChart, signOf } from '@/core/astro'
import type { CastContext, QuestionInput, Topic } from '@/core/types'
import { LILLY_CONSIDERATIONS, houseFact, lillyHouse, lillyPlanet } from '@/data/astro'
import { horary, type ConsiderationSlug } from './index'

/**
 * 行星黃經已在 src/core/astro.test.ts 對照 JPL Horizons；這裡測 engine 規則。
 * 判斷前考量的條件由規格指定：上升 0–3°／27–30°、月亮空亡、月亮在燃燒之路 15° 天秤至 15° 天蠍、土星在 1 或 7 宮。
 * 前三項與土星在 1 宮，已對照 archive.org 的 Lilly《Christian Astrology》1647 版 OCR 原文確認（該 OCR 品質不足以收入資料）；
 * 土星在 7 宮一項在該段原文中未讀到（只讀到「第七宮受剋」與「土星在上升」），依規格保留。
 */

const NO_RNG: CastContext = {
  rng: () => {
    throw new Error('horary 不得使用 rng')
  },
  now: new Date('2030-01-01T00:00:00Z'),
}

const LAT = 51.5
const LON = -0.12
const TOPICS: Topic[] = ['感情', '事業', '財運', '健康', '學業', '其他']

function question(askedAt: string, topic: Topic = '感情'): QuestionInput {
  return { text: 'x', topic, timeframe: '不限', askedAt, latitude: LAT, longitude: LON, timezone: 'Europe/London' }
}

const focus = (topic: Topic) => ({ topic, timeframe: '不限' as const })

const START = Date.UTC(2024, 0, 1)
const at = (minutes: number) => new Date(START + minutes * 60000).toISOString()

describe('horary.cast', () => {
  it('引擎設定', () => {
    expect(horary.id).toBe('horary')
    expect(horary.kind).toBe('divination')
    expect(horary.version).toBe('1.0.0')
    expect(horary.school.houses).toBe('Regiomontanus')
    expect(horary.school.orbs).toBe('Lilly moiety')
    expect(horary.school.text).toBe('William Lilly《Christian Astrology》(1659)')
  })

  it('六個類別對應問題宮：感情 7、事業 10、財運 2、健康 6、學業 9、其他 1', () => {
    const expected: Record<Topic, number> = { 感情: 7, 事業: 10, 財運: 2, 健康: 6, 學業: 9, 其他: 1 }
    for (const t of TOPICS) {
      expect(horary.cast(question(at(0), t), NO_RNG).questionHouse).toBe(expected[t])
      expect(TOPIC_HOUSE[t]).toBe(expected[t])
    }
  })

  it('徵象星：問卜者 = 1 宮宮主、所問事 = 問題宮宮主；同輸入同輸出，不用 rng', () => {
    for (const t of TOPICS) {
      const c = horary.cast(question(at(600), t), NO_RNG)
      const core = computeChart(new Date(at(600)), LAT, LON)
      expect(c.querent).toBe(SIGN_RULER[signOf(core.cusps[0])])
      expect(c.quesited).toBe(SIGN_RULER[signOf(core.cusps[TOPIC_HOUSE[t] - 1])])
      expect(horary.cast(question(at(600), t), NO_RNG)).toEqual(c)
    }
    const other = horary.cast(question(at(600), '其他'), NO_RNG)
    expect(other.querent).toBe(other.quesited)
    expect(other.significatorAspect).toBeNull()
  })

  it('兩徵象星相位：取兩星之間容許度最小的托勒密相位，沒有就 null', () => {
    let withAspect = 0
    let without = 0
    for (let i = 0; i < 300; i++) {
      const c = horary.cast(question(at(i * 407), '事業'), NO_RNG)
      if (c.querent === c.quesited) continue
      const between = c.chart.aspects.filter(
        (a) => [a.a, a.b].includes(c.querent) && [a.a, a.b].includes(c.quesited),
      )
      if (between.length === 0) {
        expect(c.significatorAspect).toBeNull()
        without++
      } else {
        expect(c.significatorAspect).toEqual(between.sort((x, y) => x.orb - y.orb)[0])
        withAspect++
      }
    }
    expect(withAspect).toBeGreaterThan(0)
    expect(without).toBeGreaterThan(0)
  })

  it('月亮下一個相位：精確時刻在提問之後；空亡即相位發生在下一個星座', () => {
    for (let i = 0; i < 60; i++) {
      const c = horary.cast(question(at(i * 911)), NO_RNG)
      expect(c.moonNextAspect).not.toBeNull()
      expect(new Date(c.moonNextAspect!.exactAt).getTime()).toBeGreaterThan(new Date(c.askedAt).getTime())
      expect(c.chart.voidOfCourse).toBe(c.moonNextAspect!.inNextSign)
    }
  })
})

describe('判斷前考量', () => {
  const slugsOf = (c: ReturnType<typeof horary.cast>) => c.considerations.map((x) => x.slug)

  it('各條件觸發與否，與盤面數值逐盤吻合（掃 1500 盤）', () => {
    const seen = new Set<ConsiderationSlug>()
    for (let i = 0; i < 1500; i++) {
      const c = horary.cast(question(at(i * 97)), NO_RNG)
      const ch = c.chart
      const slugs = slugsOf(c)
      const early = ch.asc.degree < 3 || ch.asc.degree >= 27
      const moon = ch.bodies.Moon.longitude
      const via = moon >= 195 && moon <= 225
      const saturn = ch.bodies.Saturn.house === 1 || ch.bodies.Saturn.house === 7
      expect(slugs.includes('ascendant-early-late')).toBe(early)
      expect(slugs.includes('moon-void-of-course')).toBe(ch.voidOfCourse)
      expect(slugs.includes('moon-via-combusta')).toBe(via)
      expect(slugs.includes('saturn-in-1st-or-7th')).toBe(saturn)
      slugs.forEach((s) => seen.add(s))
    }
    // 四種條件在掃描範圍內都至少觸發過一次，否則上面的 toBe 只測到 false
    expect([...seen].sort()).toEqual([
      'ascendant-early-late',
      'moon-via-combusta',
      'moon-void-of-course',
      'saturn-in-1st-or-7th',
    ])
  })
})

describe('horary.annotate', () => {
  it('問題宮含義 + 兩徵象星；id 依規格，statement 等於資料原文', () => {
    for (const t of TOPICS) {
      const c = horary.cast(question(at(1234), t), NO_RNG)
      const facts = horary.annotate(c, focus(t))
      const n = TOPIC_HOUSE[t]
      expect(facts[0]).toEqual(houseFact(n, `horary.house.${n}`, t))
      expect(facts[0].statement).toBe(lillyHouse(n).statement)
      expect(facts[1].id).toBe(`horary.significator.querent.${c.querent}`)
      expect(facts[1].statement).toBe(lillyPlanet(c.querent).statement)
      expect(facts[2].id).toBe(`horary.significator.quesited.${c.quesited}`)
      expect(facts[2].statement).toBe(lillyPlanet(c.quesited).statement)
      for (const f of facts) {
        expect(f.topics).toEqual([t])
        expect(f.polarity).toBeNull()
        expect(f.source.startsWith('William Lilly《Christian Astrology》·')).toBe(true)
      }
    }
  })

  it('同盤 id 唯一（含「其他」類別兩徵象星同星）', () => {
    for (const t of TOPICS) {
      for (let i = 0; i < 50; i++) {
        const c = horary.cast(question(at(i * 701), t), NO_RNG)
        const ids = horary.annotate(c, focus(t)).map((f) => f.id)
        expect(new Set(ids).size).toBe(ids.length)
      }
    }
  })

  it('Considerations 原文目前缺席：不產生 horary.consideration.* 的 Fact，只出宮位與行星', () => {
    expect(LILLY_CONSIDERATIONS).toHaveLength(0)
    let triggered = 0
    for (let i = 0; i < 300; i++) {
      const c = horary.cast(question(at(i * 97)), NO_RNG)
      const facts = horary.annotate(c, focus('感情'))
      if (c.considerations.length > 0) triggered++
      expect(facts.some((f) => f.id.startsWith('horary.consideration.'))).toBe(false)
      expect(facts).toHaveLength(3)
    }
    expect(triggered).toBeGreaterThan(0)
    expect(PLANETS.length).toBe(7)
  })
})
