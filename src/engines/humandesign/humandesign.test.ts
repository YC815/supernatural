import { SearchSunLongitude } from 'astronomy-engine'
import { describe, expect, it } from 'vitest'
import { norm180, norm360 } from '@/core/astro'
import type { BirthInput, CastContext, Topic } from '@/core/types'
import { hexagramByNumber } from '@/data/iching'
import { HD_BODIES, activationOf, designInstant, humandesign, type HdBody, type HumanDesignChart } from './index'
import { sunLongitude } from './calc'

/**
 * 對照來源：HD Universe 公開星盤（hd-universe.com/constellation/public/curator:world_leaders，
 * 頁面標示以 Swiss Ephemeris（SWIEPH）、tropical 計算），2026-11-20 查得。
 * 下列 gate.line 逐字抄自該頁「Personality／Design」表格。
 */

const NO_RNG: CastContext = {
  rng: () => {
    throw new Error('humandesign 不得使用 rng')
  },
  now: new Date('2030-01-01T00:00:00Z'),
}

function birth(instant: string, overrides: Partial<BirthInput> = {}): BirthInput {
  return {
    instant,
    localCivil: instant.slice(0, 16),
    trueSolar: instant.slice(0, 16),
    timeKnown: true,
    latitude: 0,
    longitude: 0,
    timezone: 'UTC',
    gender: 'male',
    ...overrides,
  }
}

type Table = Record<HdBody, [string, string]>

interface Fixture {
  name: string
  /** 出生瞬間 UTC */
  instant: string
  type: HumanDesignChart['type']
  authority: HumanDesignChart['authority']
  profile: string
  definition: HumanDesignChart['definition']
  channels: string[]
  table: Table
}

const FIXTURES: Fixture[] = [
  {
    // Barack Obama：1961-08-04 19:24 GMT-10，Honolulu（AA 級，出生證明）
    // HD Universe：Projector · 6/2 · Emotional · Single Definition · 通道 30-41
    name: 'Obama',
    instant: '1961-08-05T05:24:00Z',
    type: 'projector',
    authority: 'emotional',
    profile: '6/2',
    definition: 'single',
    channels: ['30-41'],
    table: {
      Sun: ['33.6', '2.2'],
      Earth: ['19.6', '1.2'],
      NorthNode: ['29.3', '59.4'],
      SouthNode: ['30.3', '55.4'],
      Moon: ['20.4', '38.5'],
      Mercury: ['31.1', '2.6'],
      Venus: ['15.4', '21.4'],
      Mars: ['47.6', '56.4'],
      Jupiter: ['60.5', '41.5'],
      Saturn: ['61.5', '60.4'],
      Uranus: ['29.1', '4.3'],
      Neptune: ['44.2', '44.3'],
      Pluto: ['40.2', '59.6'],
    },
  },
  {
    // George W. Bush：1946-07-06 07:26 GMT-4，New Haven（出生證明）
    // HD Universe：Manifestor · 5/1 · Emotional · Single Definition · 通道 11-56、35-36
    name: 'G. W. Bush',
    instant: '1946-07-06T11:26:00Z',
    type: 'manifestor',
    authority: 'emotional',
    profile: '5/1',
    definition: 'single',
    channels: ['11-56', '35-36'],
    table: {
      Sun: ['39.5', '51.1'],
      Earth: ['38.5', '57.1'],
      NorthNode: ['45.4', '12.1'],
      SouthNode: ['26.4', '11.1'],
      Moon: ['57.2', '16.6'],
      Mercury: ['33.3', '36.6'],
      Venus: ['4.3', '3.6'],
      Mars: ['40.4', '62.3'],
      Jupiter: ['57.4', '32.3'],
      Saturn: ['56.1', '53.4'],
      Uranus: ['45.3', '35.4'],
      Neptune: ['18.3', '18.4'],
      Pluto: ['33.4', '33.2'],
    },
  },
  {
    // Donald Trump：1946-06-14 10:54 GMT-4，Queens（出生證明）
    // HD Universe：Manifesting Generator · 1/3 · Emotional · Single Definition · 通道 6-59、17-62、21-45、35-36
    name: 'Trump',
    instant: '1946-06-14T14:54:00Z',
    type: 'manifesting-generator',
    authority: 'emotional',
    profile: '1/3',
    definition: 'single',
    channels: ['6-59', '17-62', '21-45', '35-36'],
    table: {
      Sun: ['12.1', '36.3'],
      Earth: ['11.1', '6.3'],
      NorthNode: ['45.5', '12.4'],
      SouthNode: ['26.5', '11.4'],
      Moon: ['26.5', '59.6'],
      Mercury: ['52.6', '21.1'],
      Venus: ['62.6', '17.2'],
      Mars: ['29.3', '53.2'],
      Jupiter: ['57.3', '32.6'],
      Saturn: ['62.4', '53.4'],
      Uranus: ['45.1', '35.3'],
      Neptune: ['18.3', '18.4'],
      Pluto: ['33.3', '33.3'],
    },
  },
]

const focus = (topic: Topic) => ({ topic, timeframe: '不限' as const })
const fmt = (a: { gate: number; line: number }) => `${a.gate}.${a.line}`

describe('閘門輪', () => {
  it('閘門 41 起於水瓶 2°00′（302°），閘門 19 起於水瓶 7°37′30″，春分點落在 25.2', () => {
    expect(fmt(activationOf(302))).toBe('41.1')
    expect(fmt(activationOf(301.9999))).toBe('60.6')
    expect(fmt(activationOf(302 + 5.625))).toBe('19.1')
    expect(fmt(activationOf(0))).toBe('25.2')
    // 閘門 1 起於天蠍 13°15′（223.25°），閘門 2 起於金牛 13°15′（43.25°）
    expect(fmt(activationOf(223.25))).toBe('1.1')
    expect(fmt(activationOf(43.25))).toBe('2.1')
  })
})

describe('設計時刻（太陽回推 88°）', () => {
  for (const f of FIXTURES) {
    it(`${f.name}：太陽黃經差 88° 誤差 < 1e-6°，與 astronomy-engine SearchSunLongitude 相差 < 1 秒`, () => {
      const b = new Date(f.instant)
      const d = designInstant(b)
      const diff = norm180(sunLongitude(b) - sunLongitude(d) - 88)
      expect(Math.abs(diff)).toBeLessThan(1e-6)
      const days = (b.getTime() - d.getTime()) / 86400000
      expect(days).toBeGreaterThan(85)
      expect(days).toBeLessThan(93)
      const target = norm360(sunLongitude(b) - 88)
      const ref = SearchSunLongitude(target, new Date(b.getTime() - 95 * 86400000), 10)!
      expect(Math.abs(ref.date.getTime() - d.getTime())).toBeLessThan(1000)
    })
  }
})

describe('humandesign.cast：對照 HD Universe', () => {
  for (const f of FIXTURES) {
    it(`${f.name}：類型、權威、角色、定義、通道與 26 個 gate.line 全部一致`, () => {
      const c = humandesign.cast(birth(f.instant), NO_RNG)
      expect(c.type).toBe(f.type)
      expect(c.authority).toBe(f.authority)
      expect(c.profile?.label).toBe(f.profile)
      expect(c.definition).toBe(f.definition)
      expect(c.channels.map((x) => x.gates.join('-'))).toEqual(f.channels)
      for (const b of HD_BODIES) {
        expect([fmt(c.personality[b]), fmt(c.design[b])], b).toEqual(f.table[b])
      }
    })
  }

  it('Margaret Thatcher（1925-10-13 09:00 UT，Grantham）：Generator · Sacral · 5/1 · Triple Split，閘門逐一一致', () => {
    // HD Universe 同上；該頁只列閘門不列爻，Profile 取自列表頁「Generator · 5/1」
    const c = humandesign.cast(birth('1925-10-13T09:00:00Z'), NO_RNG)
    expect(c.type).toBe('generator')
    expect(c.authority).toBe('sacral')
    expect(c.profile?.label).toBe('5/1')
    expect(c.definition).toBe('triple-split')
    expect(c.channels.map((x) => x.gates.join('-'))).toEqual(['7-31', '24-61', '32-54', '34-57'])
    const gates: Record<HdBody, [number, number]> = {
      Sun: [57, 62], Earth: [51, 61], NorthNode: [56, 31], SouthNode: [60, 41], Moon: [29, 24],
      Mercury: [32, 7], Venus: [34, 7], Mars: [18, 33], Jupiter: [38, 54], Saturn: [1, 44],
      Uranus: [22, 36], Neptune: [4, 4], Pluto: [39, 39],
    }
    for (const b of HD_BODIES) expect([c.personality[b].gate, c.design[b].gate], b).toEqual(gates[b])
  })

  it('Taylor Swift（1989-12-13 05:17 EST，出生時間未證實）：Projector · Splenic · 5/1 · 左角度 26/45 | 6/36', () => {
    // 對照：thewildwildpixel.squarespace.com/blog/tayor-swift-humandesign-chart（2026-11-20 查得；
    // 該頁寫明 Projector、Splenic、5/1、定義中心為意志力／直覺／根部、Left Angle Cross of Confrontation，
    // 通道 28-38 與 Judgment(18-58)、Surrender(26-44)）
    const c = humandesign.cast(birth('1989-12-13T10:17:00Z'), NO_RNG)
    expect(c.type).toBe('projector')
    expect(c.authority).toBe('splenic')
    expect(c.profile?.label).toBe('5/1')
    expect(c.definedCenters).toEqual(['heart', 'spleen', 'root'])
    expect(c.channels.map((x) => x.gates.join('-'))).toEqual(['18-58', '26-44', '28-38'])
    expect(c.cross).toEqual({ angle: 'left', gates: [26, 45, 6, 36] })
  })

  it('同輸入同輸出、可 JSON 序列化、不用 rng', () => {
    const a = humandesign.cast(birth(FIXTURES[0].instant), NO_RNG)
    expect(humandesign.cast(birth(FIXTURES[0].instant), NO_RNG)).toEqual(a)
    expect(JSON.parse(JSON.stringify(a))).toEqual(a)
    expect(a.possibleChannels).toEqual([])
    for (const b of HD_BODIES) expect(a.personality[b].stable && a.design[b].stable).toBe(true)
  })
})

describe('時辰不詳', () => {
  // 照 normalizeBirth 慣例：當地 12:00。Obama 生日 1961-08-04，HST(-10) 正午 = 22:00Z
  const noon = '1961-08-04T22:00:00Z'
  const c = humandesign.cast(birth(noon, { timeKnown: false, timezone: 'Pacific/Honolulu' }), NO_RNG)
  const hourly = Array.from({ length: 24 }, (_, h) =>
    humandesign.cast(birth(new Date(Date.parse(noon) + (h - 12) * 3600000).toISOString()), NO_RNG),
  )

  it('月亮一天走 12° 以上（超過兩個閘門）標為不穩定；其餘天體的 stable 與整點結果一致', () => {
    expect(c.personality.Moon.stable).toBe(false)
    for (const b of HD_BODIES) {
      const varies = hourly.some((h) => fmt(h.personality[b]) !== fmt(hourly[0].personality[b]))
      if (varies) expect(c.personality[b].stable, b).toBe(false)
    }
  })

  it('非 null 的結論在當天每個整點都成立；通道只收整天成立的', () => {
    for (const h of hourly) {
      if (c.type) expect(h.type).toBe(c.type)
      if (c.authority) expect(h.authority).toBe(c.authority)
      if (c.profile) expect(h.profile).toEqual(c.profile)
      if (c.definition) expect(h.definition).toBe(c.definition)
      const keys = h.channels.map((x) => x.gates.join('-'))
      for (const ch of c.channels) expect(keys).toContain(ch.gates.join('-'))
    }
    const anyDiff = hourly.some((h) => h.type !== hourly[0].type)
    if (anyDiff) expect(c.type).toBeNull()
  })

  it('annotate 略過 null 的項目，id 仍唯一', () => {
    const facts = humandesign.annotate(c, focus('事業'))
    const ids = facts.map((f) => f.id)
    expect(new Set(ids).size).toBe(ids.length)
    if (!c.type) expect(ids.some((id) => id.startsWith('humandesign.type.'))).toBe(false)
  })
})

describe('humandesign.annotate', () => {
  const chart = humandesign.cast(birth(FIXTURES[0].instant), NO_RNG)

  it('引擎設定', () => {
    expect(humandesign.id).toBe('humandesign')
    expect(humandesign.kind).toBe('natal')
    expect(humandesign.version).toBe('1.0.0')
    expect(humandesign.school.nodes).toBe('真交點（密切軌道）')
  })

  it('Obama：類型、策略、權威、角色、定義、中心、通道、太陽閘門、輪迴交叉依序產生', () => {
    const facts = humandesign.annotate(chart, focus('感情'))
    expect(facts.map((f) => f.id)).toEqual([
      'humandesign.type.projector',
      'humandesign.strategy.projector',
      'humandesign.authority.emotional',
      'humandesign.profile.6-2',
      'humandesign.definition.single',
      'humandesign.center.solar-plexus',
      'humandesign.center.root',
      'humandesign.channel.30-41',
      'humandesign.sun.personality.33.6',
      'humandesign.sun.design.2.2',
      'humandesign.cross.left',
    ])
    for (const f of facts) {
      expect(f.topics).toEqual(['感情'])
      expect(f.polarity).toBeNull()
      expect(f.statement.length).toBeGreaterThan(10)
    }
  })

  it('通道與太陽閘門的斷語逐字引用《周易》卦辭、爻辭', () => {
    const facts = humandesign.annotate(chart, focus('事業'))
    const ch = facts.find((f) => f.id === 'humandesign.channel.30-41')!
    expect(ch.statement).toContain(hexagramByNumber(30).judgment)
    expect(ch.statement).toContain(hexagramByNumber(41).judgment)
    expect(ch.source).toBe('周易·離卦、損卦 卦辭（閘門與文王卦序同號）')
    const sun = facts.find((f) => f.id === 'humandesign.sun.personality.33.6')!
    const h = hexagramByNumber(33)
    expect(sun.statement).toContain(h.yao[5].text)
    expect(sun.source).toBe(`周易·遯卦·${h.yao[5].label}（閘門與文王卦序同號）`)
  })

  it('交叉斷語列出四個閘門', () => {
    const cross = humandesign.annotate(chart, focus('其他')).at(-1)!
    expect(cross.statement).toContain('33/19 | 2/1')
  })

  it('其餘固定資料各類型都能 annotate（每個 fixture 不丟例外、id 唯一）', () => {
    for (const f of FIXTURES) {
      const facts = humandesign.annotate(humandesign.cast(birth(f.instant), NO_RNG), focus('財運'))
      const ids = facts.map((x) => x.id)
      expect(new Set(ids).size).toBe(ids.length)
      for (const id of ids) expect(id.startsWith('humandesign.')).toBe(true)
    }
  })
})
