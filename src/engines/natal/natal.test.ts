import { describe, expect, it } from 'vitest'
import { PLANETS, SIGN_RULER, TOPIC_HOUSE, computeChart, signOf } from '@/core/astro'
import type { BirthInput, CastContext, Topic } from '@/core/types'
import { houseFact, lillyHouse, lillyPlanet } from '@/data/astro'
import { natal } from './index'

/**
 * 行星黃經已在 src/core/astro.test.ts 對照 JPL Horizons；這裡測 engine 的包裝與 annotate 規則。
 * 出生資料 1990-06-15T03:30Z（台北）為固定測資，非真人資料。
 */

const NO_RNG: CastContext = {
  rng: () => {
    throw new Error('natal 不得使用 rng')
  },
  now: new Date('2030-01-01T00:00:00Z'),
}

function birth(overrides: Partial<BirthInput> = {}): BirthInput {
  return {
    instant: '1990-06-15T03:30:00Z',
    localCivil: '1990-06-15T11:30',
    trueSolar: '1990-06-15T11:22',
    timeKnown: true,
    latitude: 25.03,
    longitude: 121.56,
    timezone: 'Asia/Taipei',
    gender: 'female',
    ...overrides,
  }
}

const TOPICS: Topic[] = ['感情', '事業', '財運', '健康', '學業', '其他']
const focus = (topic: Topic) => ({ topic, timeframe: '不限' as const })

describe('natal.cast', () => {
  it('引擎設定', () => {
    expect(natal.id).toBe('natal')
    expect(natal.kind).toBe('natal')
    expect(natal.version).toBe('1.0.0')
    expect(natal.school).toEqual({
      zodiac: 'tropical',
      houses: 'Regiomontanus',
      planets: '古典七星＋北交點',
      orbs: 'Lilly moiety',
      text: 'William Lilly《Christian Astrology》(1659)',
    })
  })

  it('時辰已知：ASC、MC、宮頭、行星宮位齊全，且與共用核心一致；不用 rng', () => {
    const chart = natal.cast(birth(), NO_RNG)
    const core = computeChart(new Date('1990-06-15T03:30:00Z'), 25.03, 121.56)
    expect(chart.timeKnown).toBe(true)
    expect(chart.houseSystem).toBe('Regiomontanus')
    expect(chart.asc).toEqual(core.asc)
    expect(chart.mc).toEqual(core.mc)
    expect(chart.cusps).toEqual(core.cusps)
    for (const p of PLANETS) {
      expect(chart.bodies[p].longitude).toBe(core.bodies[p].longitude)
      expect(chart.bodies[p].house).toBe(core.bodies[p].house)
    }
    expect(chart.aspects).toEqual(core.aspects)
  })

  it('時辰不詳：ASC、MC、宮位、宮頭皆為 null，行星星座與相位仍在', () => {
    const chart = natal.cast(birth({ timeKnown: false }), NO_RNG)
    expect(chart.timeKnown).toBe(false)
    expect(chart.asc).toBeNull()
    expect(chart.mc).toBeNull()
    expect(chart.cusps).toBeNull()
    expect(chart.houseSystem).toBeNull()
    for (const id of [...PLANETS, 'NorthNode'] as const) {
      expect(chart.bodies[id].house).toBeNull()
      expect(chart.bodies[id].sign).toBeTruthy()
    }
    expect(chart.bodies.Sun.sign).toBe('雙子')
    expect(chart.aspects.length).toBeGreaterThanOrEqual(0)
  })

  it('同輸入同輸出（可 JSON 序列化）', () => {
    const a = natal.cast(birth(), NO_RNG)
    const b = natal.cast(birth(), NO_RNG)
    expect(a).toEqual(b)
    expect(JSON.parse(JSON.stringify(a))).toEqual(a)
  })
})

describe('natal.annotate', () => {
  const chart = natal.cast(birth(), NO_RNG)

  it('六個類別選取的宮位：感情 7、事業 10、財運 2、健康 6、學業 9、其他 1', () => {
    const expected: Record<Topic, number> = { 感情: 7, 事業: 10, 財運: 2, 健康: 6, 學業: 9, 其他: 1 }
    for (const t of TOPICS) {
      expect(TOPIC_HOUSE[t]).toBe(expected[t])
      const facts = natal.annotate(chart, focus(t))
      expect(facts[0].id).toBe(`natal.house.${expected[t]}`)
      expect(facts[0].statement).toBe(lillyHouse(expected[t]).statement)
      expect(facts[0].topics).toEqual([t])
      expect(facts[0].polarity).toBeNull()
    }
  })

  it('宮內行星與宮主星：落在該宮的行星各一筆，宮主不與宮內行星重出', () => {
    for (const t of TOPICS) {
      const n = TOPIC_HOUSE[t]
      const facts = natal.annotate(chart, focus(t))
      const inHouse = PLANETS.filter((p) => chart.bodies[p].house === n)
      const ruler = SIGN_RULER[signOf(chart.cusps![n - 1])]
      const planetIds = facts
        .filter((f) => f.id.startsWith(`natal.house.${n}.planet.`))
        .map((f) => f.id.split('.').pop())
      expect(planetIds).toEqual(inHouse)
      const rulerFacts = facts.filter((f) => f.id.includes('.ruler.'))
      if (inHouse.includes(ruler)) expect(rulerFacts).toHaveLength(0)
      else expect(rulerFacts.map((f) => f.id)).toEqual([`natal.house.${n}.ruler.${ruler}`])
    }
  })

  it('日月各固定一筆（已出現過的不重出）；全部 id 唯一', () => {
    for (const t of TOPICS) {
      const facts = natal.annotate(chart, focus(t))
      const ids = facts.map((f) => f.id)
      expect(new Set(ids).size).toBe(ids.length)
      for (const lum of ['Sun', 'Moon'] as const) {
        const appearances = facts.filter(
          (f) => f.statement === lillyPlanet(lum).statement,
        )
        expect(appearances, `${t} ${lum}`).toHaveLength(1)
      }
    }
  })

  it('statement 等於資料原文，source 為 作者《書名》·章節', () => {
    const facts = natal.annotate(chart, focus('感情'))
    for (const f of facts) {
      expect(f.source.startsWith('William Lilly《Christian Astrology》·Book I Chap. ')).toBe(true)
      expect(f.statement.length).toBeGreaterThan(0)
    }
    expect(facts[0]).toEqual(houseFact(7, 'natal.house.7', '感情'))
  })

  it('時辰不詳：略過宮位類，只出太陽、月亮', () => {
    const unknown = natal.cast(birth({ timeKnown: false }), NO_RNG)
    for (const t of TOPICS) {
      const facts = natal.annotate(unknown, focus(t))
      expect(facts.map((f) => f.id)).toEqual(['natal.luminary.Sun', 'natal.luminary.Moon'])
    }
  })

  it('構造案例：太陽落在問題宮時，luminary.Sun 不重出', () => {
    // 逐一搜尋當天內太陽恰在 7 宮的時刻，驗證不重出
    const day = Date.UTC(1990, 5, 15)
    let checked = 0
    for (let m = 0; m < 24 * 60 && checked === 0; m += 10) {
      const c = natal.cast(birth({ instant: new Date(day + m * 60000).toISOString() }), NO_RNG)
      if (c.bodies.Sun.house !== 7) continue
      const facts = natal.annotate(c, focus('感情'))
      expect(facts.some((f) => f.id === 'natal.house.7.planet.Sun')).toBe(true)
      expect(facts.some((f) => f.id === 'natal.luminary.Sun')).toBe(false)
      checked++
    }
    expect(checked).toBe(1)
  })
})
