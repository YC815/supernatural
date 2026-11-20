import { describe, expect, it } from 'vitest'
import { createRng } from '@/core/rng'
import type { Focus, Rng, Topic } from '@/core/types'
import { FIGURES, figureById, figureByRows } from '@/data/geomancy'
import { addFigures, castMothers, chartFromMothers, geomancy, TOPIC_HOUSE } from './index'

const ctxOf = (rng: Rng) => ({ rng, now: new Date('2026-01-01T00:00:00Z') })
const focusOf = (topic: Topic): Focus => ({ topic, timeframe: '不限' })
const input = {
  text: '問',
  topic: '事業' as const,
  timeframe: '不限' as const,
  askedAt: '2026-01-01T00:00:00Z',
  latitude: 25,
  longitude: 121.5,
  timezone: 'Asia/Taipei',
}

function scripted(values: number[]): Rng {
  let i = 0
  return () => {
    if (i >= values.length) throw new Error('假 rng 用盡')
    return values[i++]
  }
}

describe('十六象資料', () => {
  it('16 個象，點數圖樣互不相同，每個都能由點數查回', () => {
    expect(FIGURES).toHaveLength(16)
    expect(new Set(FIGURES.map((f) => f.rows.join(''))).size).toBe(16)
    for (const f of FIGURES) expect(figureByRows(f.rows)?.id).toBe(f.id)
  })
  it('對照 Agrippa 圖表（Turner 1655，Wikisource 第 27 頁）：點數由上而下', () => {
    const rows = (id: string) => figureById(id)?.rows.join('')
    expect(rows('fortuna-major')).toBe('2211')
    expect(rows('fortuna-minor')).toBe('1122')
    expect(rows('via')).toBe('1111')
    expect(rows('populus')).toBe('2222')
    expect(rows('acquisitio')).toBe('2121')
    expect(rows('laetitia')).toBe('1222')
    expect(rows('puella')).toBe('1211')
    expect(rows('amissio')).toBe('1212')
    expect(rows('conjunctio')).toBe('2112')
    expect(rows('albus')).toBe('2212')
    expect(rows('puer')).toBe('1121')
    expect(rows('rubeus')).toBe('2122')
    expect(rows('carcer')).toBe('1221')
    expect(rows('tristitia')).toBe('2221')
    expect(rows('caput')).toBe('2111')
    expect(rows('cauda')).toBe('1112')
  })
  it('每象 12 宮斷語齊全（Cauda 除外），原文未被截斷', () => {
    for (const f of FIGURES) {
      if (f.id === 'cauda') {
        expect(f.houses.every((h) => h === null)).toBe(true)
        continue
      }
      expect(f.houses).toHaveLength(12)
      for (const h of f.houses) {
        expect(typeof h).toBe('string')
        expect((h as string).length).toBeGreaterThan(40)
        expect(h).not.toMatch(/[<>{}|]/)
      }
    }
  })
  it('抽查原文：Fortuna major 第 1 宮、Via 第 2 宮', () => {
    expect(figureById('fortuna-major')?.houses[0]).toMatch(/^Fortuna major being found in the first House, giveth long life/)
    expect(figureById('via')?.houses[1]).toMatch(/^In the second, he increaseth substance and riches/)
  })
})

describe('推導', () => {
  // 例題：Agrippa 第四書 Table 2 的四個母象（Albus、Puer、Tristitia、Via），
  // 女象依其文字規則（取各母象同一行，由上而下），其餘依通行土占教科書規則（逐行奇偶相加）手算：
  //   女象 Acquisitio, Acquisitio, Carcer, Caput；姪象 Via, Cauda, Populus, Cauda；
  //   右證人 Tristitia，左證人 Cauda，判官 Via（4 點，偶），和解者 Puer。
  it('Agrippa 例題四母象', () => {
    const c = chartFromMothers(['albus', 'puer', 'tristitia', 'via'])
    expect(c.daughters).toEqual(['acquisitio', 'acquisitio', 'carcer', 'caput'])
    expect(c.nieces).toEqual(['via', 'cauda', 'populus', 'cauda'])
    expect(c.rightWitness).toBe('tristitia')
    expect(c.leftWitness).toBe('cauda')
    expect(c.judge).toBe('via')
    expect(c.reconciler).toBe('puer')
    expect(c.houses).toEqual([
      'albus', 'puer', 'tristitia', 'via',
      'acquisitio', 'acquisitio', 'carcer', 'caput',
      'via', 'cauda', 'populus', 'cauda',
    ])
  })
  it('四母象全是 Via：判官 Populus、和解者 Via', () => {
    const c = chartFromMothers(['via', 'via', 'via', 'via'])
    expect(c.daughters).toEqual(['via', 'via', 'via', 'via'])
    expect(c.nieces).toEqual(['populus', 'populus', 'populus', 'populus'])
    expect(c.judge).toBe('populus')
    expect(c.reconciler).toBe('via')
  })
  it('象相加：同行得雙點、異行得單點', () => {
    expect(addFigures('via', 'via')).toBe('populus')
    expect(addFigures('via', 'populus')).toBe('via')
    expect(addFigures('albus', 'puer')).toBe('via')
  })
  it('母象不是 4 個就丟錯', () => {
    expect(() => chartFromMothers(['via'])).toThrow()
  })
  it('任何母象組合：判官一定是偶點象（8 個偶象之一）', () => {
    const rng = createRng('invariant')
    for (let i = 0; i < 500; i++) {
      const c = chartFromMothers(castMothers(rng))
      const points = (figureById(c.judge)?.rows ?? []).reduce((a, b) => a + b, 0)
      expect(points % 2).toBe(0)
    }
  })
})

describe('cast', () => {
  it('依序抽 16 次 rng：< 0.5 單點、否則雙點', () => {
    // Albus 2212、Puer 1121、Tristitia 2221、Via 1111
    const v = (rows: number[]) => rows.map((n) => (n === 1 ? 0.1 : 0.9))
    const rng = scripted([...v([2, 2, 1, 2]), ...v([1, 1, 2, 1]), ...v([2, 2, 2, 1]), ...v([1, 1, 1, 1])])
    const chart = geomancy.cast(input, ctxOf(rng))
    expect(chart.mothers).toEqual(['albus', 'puer', 'tristitia', 'via'])
    expect(chart.judge).toBe('via')
  })
  it('同 seed 同盤，不同 seed 大多不同盤', () => {
    const a = geomancy.cast(input, ctxOf(createRng('s1')))
    const b = geomancy.cast(input, ctxOf(createRng('s1')))
    expect(a).toEqual(b)
    const set = new Set(
      Array.from({ length: 30 }, (_, i) => JSON.stringify(geomancy.cast(input, ctxOf(createRng(`seed${i}`))).mothers)),
    )
    expect(set.size).toBeGreaterThan(20)
  })
  it('基本資料', () => {
    expect(geomancy.id).toBe('geomancy')
    expect(geomancy.kind).toBe('divination')
    expect(geomancy.version).toBe('1.0.0')
  })
})

describe('annotate', () => {
  const chart = chartFromMothers(['albus', 'puer', 'tristitia', 'via'])
  it('事業看第 10 宮：Cauda 取反 Caput 的斷語', () => {
    expect(TOPIC_HOUSE['事業']).toBe(10)
    const facts = geomancy.annotate(chart, focusOf('事業'))
    const asked = facts.find((f) => f.id === 'geomancy.house.10.cauda')
    expect(asked?.statement).toContain('giveth the contrary judgement to Caput')
    expect(asked?.statement).toContain(figureById('caput')?.houses[9] as string)
    expect(facts.find((f) => f.id === 'geomancy.judge.via.house.10')?.statement).toBe(figureById('via')?.houses[9])
    expect(facts.find((f) => f.id === 'geomancy.house.1.albus')?.statement).toBe(figureById('albus')?.houses[0])
    expect(facts.find((f) => f.id === 'geomancy.houseMeaning.10')?.statement).toMatch(/Honours, and of Magisterial Offices/)
  })
  it('感情看第 7 宮、財運第 2 宮', () => {
    expect(geomancy.annotate(chart, focusOf('感情')).some((f) => f.id === 'geomancy.house.7.carcer')).toBe(true)
    expect(geomancy.annotate(chart, focusOf('財運')).some((f) => f.id === 'geomancy.house.2.puer')).toBe(true)
  })
  it('其他看第 1 宮，不重複列第 1 宮', () => {
    const facts = geomancy.annotate(chart, focusOf('其他'))
    expect(facts.filter((f) => f.id.startsWith('geomancy.house.')).map((f) => f.id)).toEqual(['geomancy.house.1.albus'])
  })
  it('Fact.id 唯一、source 註明出處、topics 帶 focus，吉凶取自象', () => {
    for (const topic of ['感情', '事業', '財運', '健康', '學業', '其他'] as const) {
      for (let i = 0; i < 20; i++) {
        const c = chartFromMothers(castMothers(createRng(`${topic}${i}`)))
        const facts = geomancy.annotate(c, focusOf(topic))
        expect(new Set(facts.map((f) => f.id)).size).toBe(facts.length)
        for (const f of facts) {
          expect(f.id.startsWith('geomancy.')).toBe(true)
          expect(f.source).toContain('Agrippa')
          expect(f.topics).toEqual([topic])
          expect(f.statement.length).toBeGreaterThan(10)
        }
      }
    }
    const f = geomancy.annotate(chart, focusOf('事業')).find((x) => x.id === 'geomancy.judge.via.house.10')
    expect(f?.polarity).toBe('平')
  })
})
