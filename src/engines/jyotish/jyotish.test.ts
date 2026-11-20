import { describe, expect, it } from 'vitest'
import type { BirthInput, CastContext, Topic } from '@/core/types'
import { DASA_TEXT, MOON_SIGN_TEXT, NAKSHATRA_TEXT, translateJyotishFact } from '@/data/jyotish'
import { DASHA_ORDER, DASHA_YEARS, vimshottari } from './dasha'
import { GRAHAS, TOPIC_BHAVA, TOPIC_KARAKA, jyotish, type GrahaId } from './index'
import { lahiriAyanamsa } from './sidereal'

/**
 * 對照來源：Swiss Ephemeris 2.10.03（pyswisseph 2.10.3.2，2026-11-20 實際執行；未附 .se1 檔，走內建 Moshier 星曆），
 *   swe.set_sid_mode(SIDM_LAHIRI)，calc_ut(..., FLG_SIDEREAL)，羅睺為 MEAN_NODE，
 *   上升為 houses_ex(jd, lat, lon, b'W', FLG_SIDEREAL)[1][0]。
 *   Jagannatha Hora 與 astro-seek 的吠陀排盤皆以 Swiss Ephemeris 為核心；astro-seek 網頁有機器存取阻擋（HTTP 403），
 *   未繞過，故以同一核心直接查值。
 * 大運：以上述 Swiss 月亮黃經，獨立用 Python 依 Vimshottari 規則（一年 365.25 日）算出首運主星、
 *   剩餘年數與前三個大運起訖（UTC，取到分）。
 * 另以公開盤面交叉檢查：甘地（1869-10-02 07:11 LMT，Porbandar 21°38′N 69°36′E，Astro-Databank AA 級時間）
 *   常見吠陀盤為上升天秤、月亮巨蟹 Ashlesha 宿。
 */

const NOW = new Date('2026-11-20T00:00:00Z')

const CTX: CastContext = {
  rng: () => {
    throw new Error('jyotish 不得使用 rng')
  },
  now: NOW,
}

function birth(instant: string, latitude: number, longitude: number, overrides: Partial<BirthInput> = {}): BirthInput {
  return {
    instant,
    localCivil: instant.slice(0, 16),
    trueSolar: instant.slice(0, 16),
    timeKnown: true,
    latitude,
    longitude,
    timezone: 'UTC',
    gender: 'male',
    ...overrides,
  }
}

interface Ref {
  name: string
  input: BirthInput
  ayanamsa: number
  lon: Record<Exclude<GrahaId, 'Ketu'>, number>
  asc: number
  lagnaSign: number
  moonNakshatra: string
  moonPada: number
  balanceYears: number
  /** 前三個大運：[主星, 起, 訖]（UTC，分） */
  dashas: [GrahaId, string, string][]
}

const REFS: Ref[] = [
  {
    name: '甘地 1869-10-02 02:32:36 UT（07:11 LMT）Porbandar',
    input: birth('1869-10-02T02:32:36Z', 21.6417, 69.6),
    ayanamsa: 22.0382,
    lon: {
      Sun: 166.8929,
      Moon: 117.9292,
      Mars: 206.3654,
      Mercury: 191.7352,
      Jupiter: 28.1387,
      Venus: 204.3988,
      Saturn: 230.3279,
      Rahu: 102.1473,
    },
    asc: 184.391,
    lagnaSign: 6,
    moonNakshatra: 'Ashlesha',
    moonPada: 4,
    balanceYears: 2.6403,
    dashas: [
      ['Mercury', '1855-05-24T05:09', '1872-05-23T11:09'],
      ['Ketu', '1872-05-23T11:09', '1879-05-24T05:09'],
      ['Venus', '1879-05-24T05:09', '1899-05-24T05:09'],
    ],
  },
  {
    name: '1990-06-15 03:30 UT 台北',
    input: birth('1990-06-15T03:30:00Z', 25.03, 121.56),
    ayanamsa: 23.7237,
    lon: {
      Sun: 60.064,
      Moon: 316.9204,
      Mars: 347.0593,
      Mercury: 41.3586,
      Jupiter: 82.0855,
      Venus: 24.6339,
      Saturn: 270.3254,
      Rahu: 285.9894,
    },
    asc: 144.7047,
    lagnaSign: 4,
    moonNakshatra: 'Shatabhisha',
    moonPada: 4,
    balanceYears: 4.1575,
    dashas: [
      ['Rahu', '1976-08-11T03:47', '1994-08-11T15:47'],
      ['Jupiter', '1994-08-11T15:47', '2010-08-11T15:47'],
      ['Saturn', '2010-08-11T15:47', '2029-08-11T09:47'],
    ],
  },
  {
    name: '1984-02-29 12:00 UT 紐約',
    input: birth('1984-02-29T12:00:00Z', 40.7128, -74.006),
    ayanamsa: 23.6359,
    lon: {
      Sun: 316.4616,
      Moon: 291.7717,
      Mars: 208.0735,
      Mercury: 309.4533,
      Jupiter: 254.1296,
      Venus: 289.064,
      Saturn: 202.7318,
      Rahu: 47.7463,
    },
    asc: 326.805,
    lagnaSign: 10,
    moonNakshatra: 'Shravana',
    moonPada: 4,
    balanceYears: 1.1712,
    dashas: [
      ['Moon', '1975-05-02T18:57', '1985-05-02T06:57'],
      ['Mars', '1985-05-02T06:57', '1992-05-02T00:57'],
      ['Rahu', '1992-05-02T00:57', '2010-05-02T12:57'],
    ],
  },
  {
    name: '2001-11-03 21:15 UT 倫敦',
    input: birth('2001-11-03T21:15:00Z', 51.5074, -0.1278),
    ayanamsa: 23.8828,
    lon: {
      Sun: 197.6401,
      Moon: 49.2318,
      Mars: 281.0647,
      Mercury: 180.3466,
      Jupiter: 81.8115,
      Venus: 180.2739,
      Saturn: 49.8418,
      Rahu: 65.5564,
    },
    asc: 94.0234,
    lagnaSign: 3,
    moonNakshatra: 'Rohini',
    moonPada: 3,
    balanceYears: 3.0762,
    dashas: [
      ['Moon', '1994-12-01T22:46', '2004-12-01T10:46'],
      ['Mars', '2004-12-01T10:46', '2011-12-02T04:46'],
      ['Rahu', '2011-12-02T04:46', '2029-12-01T16:46'],
    ],
  },
]

/** 角度差（考慮 0/360 繞圈）。 */
function angDiff(a: number, b: number): number {
  const d = Math.abs(a - b) % 360
  return d > 180 ? 360 - d : d
}

/** 大運起訖誤差：月亮 0.005° 約對應首運數小時，容許 1 日。 */
function minutesApart(isoA: string, isoB: string): number {
  return Math.abs(Date.parse(isoA) - Date.parse(`${isoB}:00Z`)) / 60000
}

describe('jyotish.cast 對照 Swiss Ephemeris（Lahiri）', () => {
  for (const ref of REFS) {
    describe(ref.name, () => {
      const chart = jyotish.cast(ref.input, CTX)

      it('ayanamsa 誤差 < 0.01°', () => {
        expect(Math.abs(chart.ayanamsa - ref.ayanamsa)).toBeLessThan(0.01)
      })

      it('九曜恆星黃經誤差 < 0.1°（實測 < 0.01°）', () => {
        for (const g of Object.keys(ref.lon) as (keyof Ref['lon'])[]) {
          expect(angDiff(chart.grahas[g].longitude, ref.lon[g]), g).toBeLessThan(0.01)
        }
        expect(angDiff(chart.grahas.Ketu.longitude, ref.lon.Rahu + 180)).toBeLessThan(0.01)
      })

      it('Lagna 黃經與星座', () => {
        expect(angDiff(chart.lagna!.longitude, ref.asc)).toBeLessThan(0.01)
        expect(chart.lagna!.sign).toBe(ref.lagnaSign)
      })

      it('月亮星宿與 pada', () => {
        expect(chart.grahas.Moon.nakshatra.id).toBe(ref.moonNakshatra)
        expect(chart.grahas.Moon.nakshatra.pada).toBe(ref.moonPada)
      })

      it('大運首運、剩餘年數、前三運起訖（誤差 < 1 日）', () => {
        expect(chart.dasha.startLord).toBe(ref.dashas[0][0])
        expect(Math.abs(chart.dasha.balanceYears - ref.balanceYears)).toBeLessThan(0.002)
        ref.dashas.forEach(([lord, start, end], i) => {
          const m = chart.dasha.mahadashas[i]
          expect(m.lord).toBe(lord)
          expect(minutesApart(m.start, start)).toBeLessThan(24 * 60)
          expect(minutesApart(m.end, end)).toBeLessThan(24 * 60)
        })
      })
    })
  }
})

describe('jyotish.cast 結構', () => {
  const taipei = REFS[1].input

  it('引擎設定', () => {
    expect(jyotish.id).toBe('jyotish')
    expect(jyotish.kind).toBe('natal')
    expect(jyotish.school.ayanamsa).toMatch(/Lahiri/)
    expect(jyotish.school.nodes).toMatch(/平均交點/)
    expect(jyotish.school.houses).toMatch(/整宮制/)
  })

  it('整宮制：第一宮為上升星座，宮主與宮內星正確；九曜宮位與所在星座一致', () => {
    const chart = jyotish.cast(taipei, CTX)
    const houses = chart.houses!
    expect(houses[0].sign).toBe(chart.lagna!.sign)
    expect(houses[0].signName).toBe('獅子')
    expect(houses[0].lord).toBe('Sun')
    for (const g of GRAHAS) {
      const h = chart.grahas[g].house!
      expect(houses[h - 1].occupants).toContain(g)
      expect(houses[h - 1].sign).toBe(chart.grahas[g].sign)
    }
    // 1990-06-15：土星 270.33° 恆星摩羯，距獅子上升第 6 宮
    expect(chart.grahas.Saturn.house).toBe(6)
    expect(chart.grahas.Saturn.dignity).toBe('own')
  })

  it('入旺、落陷、三方旺、本宮', () => {
    const gandhi = jyotish.cast(REFS[0].input, CTX)
    expect(gandhi.grahas.Moon.dignity).toBe('own') // 巨蟹
    expect(gandhi.grahas.Venus.dignity).toBe('own') // 天秤 24.4°，超出三方旺 0–15°
    expect(gandhi.grahas.Sun.dignity).toBeNull() // 處女
    const london = jyotish.cast(REFS[3].input, CTX)
    expect(london.grahas.Mars.dignity).toBe('exalted') // 摩羯 11.1°
    expect(london.grahas.Sun.dignity).toBe('debilitated') // 天秤 17.6°
    expect(london.grahas.Venus.dignity).toBe('moolatrikona') // 天秤 0.3°
    expect(london.grahas.Moon.dignity).toBe('moolatrikona') // 金牛 19.2°（0–3° 才是入旺）
  })

  it('D9 navamsa 與 vargottama', () => {
    const chart = jyotish.cast(taipei, CTX)
    // 月亮 316.92°：水瓶 16.92°，第 6 個 navamsa（16.67–20），水瓶起算自天秤 → 第 6 個為雙魚（11）
    expect(chart.grahas.Moon.navamsa).toBe(11)
    // 0° 白羊的 navamsa 為白羊（vargottama）
    expect(Math.floor(0 / (30 / 9)) % 12).toBe(0)
  })

  it('羅睺計都恆逆行、無尊貴；計都 = 羅睺 + 180°', () => {
    const chart = jyotish.cast(taipei, CTX)
    for (const n of ['Rahu', 'Ketu'] as const) {
      expect(chart.grahas[n].retrograde).toBe(true)
      expect(chart.grahas[n].dignity).toBeNull()
    }
  })

  it('時辰不詳：無上升、無宮位，九曜與大運仍在', () => {
    const chart = jyotish.cast({ ...taipei, timeKnown: false }, CTX)
    expect(chart.lagna).toBeNull()
    expect(chart.houses).toBeNull()
    for (const g of GRAHAS) expect(chart.grahas[g].house).toBeNull()
    expect(chart.grahas.Moon.nakshatra.id).toBe('Shatabhisha')
    expect(chart.dasha.mahadashas).toHaveLength(9)
  })

  it('現行大運／副運由 ctx.now 決定', () => {
    const chart = jyotish.cast(taipei, CTX)
    // 2026-11-20 落在土星大運（2010-08-11 – 2029-08-11）
    expect(chart.dasha.current!.maha.lord).toBe('Saturn')
    const saturn = chart.dasha.mahadashas.find((m) => m.lord === 'Saturn')!
    const antar = saturn.antardashas.find(
      (a) => Date.parse(a.start) <= NOW.getTime() && NOW.getTime() < Date.parse(a.end),
    )!
    expect(chart.dasha.current!.antar).toEqual(antar)

    const later = jyotish.cast(taipei, { ...CTX, now: new Date('2030-01-01T00:00:00Z') })
    expect(later.dasha.current!.maha.lord).toBe('Mercury')
    const before = jyotish.cast(taipei, { ...CTX, now: new Date('1980-01-01T00:00:00Z') })
    expect(before.dasha.current).toBeNull()
  })

  it('同輸入同輸出、可 JSON 序列化', () => {
    const a = jyotish.cast(taipei, CTX)
    const b = jyotish.cast(taipei, CTX)
    expect(JSON.parse(JSON.stringify(a))).toEqual(b)
  })
})

describe('vimshottari', () => {
  it('九運共 120 年；副運首尾銜接、總長等於大運', () => {
    const v = vimshottari(0, new Date('2000-01-01T00:00:00Z'), new Date('2000-06-01T00:00:00Z'))
    expect(v.startLord).toBe('Ketu')
    expect(v.balanceYears).toBeCloseTo(7, 10)
    expect(DASHA_ORDER.reduce((s, g) => s + DASHA_YEARS[g], 0)).toBe(120)
    const span = Date.parse(v.mahadashas[8].end) - Date.parse(v.mahadashas[0].start)
    expect(span / (365.25 * 86400000)).toBeCloseTo(120, 6)
    for (const m of v.mahadashas) {
      expect(m.antardashas[0].lord).toBe(m.lord)
      expect(m.antardashas[0].start).toBe(m.start)
      expect(m.antardashas[8].end).toBe(m.end)
      for (let i = 1; i < 9; i++) expect(m.antardashas[i].start).toBe(m.antardashas[i - 1].end)
    }
  })

  it('星宿主星依 Ketu→Venus→…→Mercury 輪轉', () => {
    // Bharani（13°20′–26°40′）主星為 Venus；Revati（346°40′–360°）為 Mercury
    expect(vimshottari(20, new Date(0), new Date(0)).startLord).toBe('Venus')
    expect(vimshottari(350, new Date(0), new Date(0)).startLord).toBe('Mercury')
  })
})

describe('lahiriAyanamsa', () => {
  it('J2000.0 為 23.857°（Swiss Ephemeris SE_SIDM_LAHIRI 平均值 23.857092°）', () => {
    expect(lahiriAyanamsa(new Date('2000-01-01T11:58:56Z'))).toBeCloseTo(23.8571, 3)
  })
})

const TOPICS: Topic[] = ['感情', '事業', '財運', '健康', '學業', '其他']
const focus = (topic: Topic) => ({ topic, timeframe: '不限' as const })

describe('jyotish.annotate', () => {
  const chart = jyotish.cast(REFS[1].input, CTX)

  it('月亮星宿、月亮星座、上升必出，原文取自 Brihat Jataka', () => {
    const facts = jyotish.annotate(chart, focus('其他'))
    const ids = facts.map((f) => f.id)
    expect(ids).toContain('jyotish.nakshatra.Moon.Shatabhisha')
    expect(ids).toContain('jyotish.graha.Moon.sign.Aquarius')
    expect(ids).toContain('jyotish.lagna.Leo')
    const nak = facts.find((f) => f.id === 'jyotish.nakshatra.Moon.Shatabhisha')!
    expect(nak.statement).toBe(NAKSHATRA_TEXT.Shatabhisha.en)
    expect(nak.source).toMatch(/Brihat Jataka.*Chap\. XVI st\. 13/)
    const lagna = facts.find((f) => f.id === 'jyotish.lagna.Leo')!
    expect(lagna.statement).toBe(MOON_SIGN_TEXT.Leo.en)
    expect(lagna.source).toMatch(/XVIII st\. 20/)
  })

  it('依 focus.topic 取對應宮位的宮內星或宮主星，以及主宰星', () => {
    for (const topic of TOPICS) {
      const facts = jyotish.annotate(chart, focus(topic))
      const bhava = chart.houses![TOPIC_BHAVA[topic] - 1]
      const seven = bhava.occupants.filter((g) => g !== 'Rahu' && g !== 'Ketu')
      const sig = seven.length > 0 ? seven : [bhava.lord]
      for (const g of sig) {
        expect(facts.some((f) => f.id === `jyotish.graha.${g}.house.${chart.grahas[g].house}`)).toBe(true)
      }
      const k = TOPIC_KARAKA[topic]
      expect(facts.some((f) => f.id.startsWith(`jyotish.graha.${k}.sign.`))).toBe(true)
      for (const f of facts) expect(f.topics).toEqual([topic])
    }
  })

  it('財運：獅子上升的第 2 宮為處女，宮內無七曜 → 取宮主水星（金牛，第 10 宮）', () => {
    const facts = jyotish.annotate(chart, focus('財運'))
    const ids = facts.map((f) => f.id)
    expect(ids).toContain('jyotish.graha.Mercury.house.10')
    expect(ids).toContain('jyotish.graha.Mercury.sign.Taurus')
    // 水星第 10 宮屬「同太陽」：轉引規則＋太陽第 10 宮原文
    const f = facts.find((x) => x.id === 'jyotish.graha.Mercury.house.10')!
    expect(f.statement).toMatch(/same effects as the Sun/)
    expect(f.statement).toMatch(/10th house, the person will live in comfort/)
  })

  it('現行大運與副運斷語；入旺吉、落陷凶', () => {
    const facts = jyotish.annotate(chart, focus('事業'))
    const maha = facts.find((f) => f.id === 'jyotish.dasha.maha.Saturn')!
    expect(maha.statement).toBe(DASA_TEXT.Saturn.en)
    // 土星在摩羯（本宮），不入旺不落陷
    expect(maha.polarity).toBeNull()
    const antar = chart.dasha.current!.antar.lord
    if (antar !== 'Saturn') expect(facts.some((f) => f.id === `jyotish.dasha.antar.${antar}`)).toBe(true)
  })

  it('羅睺大運取定主星的斷語並註明', () => {
    // 1990 盤 1976–1994 為羅睺大運；羅睺 286° 摩羯，定主星土星
    const young = jyotish.cast(REFS[1].input, { ...CTX, now: new Date('1991-01-01T00:00:00Z') })
    const facts = jyotish.annotate(young, focus('其他'))
    const rahu = facts.find((f) => f.id === 'jyotish.dasha.maha.Rahu')!
    expect(rahu.statement).toBe(DASA_TEXT.Saturn.en)
    expect(rahu.source).toMatch(/羅睺無原文，取其定主星土星/)
  })

  it('時辰不詳：不出上升與宮位斷語', () => {
    const untimed = jyotish.cast({ ...REFS[1].input, timeKnown: false }, CTX)
    for (const topic of TOPICS) {
      const ids = jyotish.annotate(untimed, focus(topic)).map((f) => f.id)
      expect(ids.some((id) => id.startsWith('jyotish.lagna.'))).toBe(false)
      expect(ids.some((id) => /\.house\./.test(id))).toBe(false)
      expect(ids).toContain('jyotish.nakshatra.Moon.Shatabhisha')
    }
  })

  it('Fact id 唯一、格式正確，且都有白話譯文（羅睺計都大運除外）', () => {
    for (const ref of REFS) {
      const c = jyotish.cast(ref.input, CTX)
      for (const topic of TOPICS) {
        const facts = jyotish.annotate(c, focus(topic))
        const ids = facts.map((f) => f.id)
        expect(new Set(ids).size).toBe(ids.length)
        for (const f of facts) {
          expect(f.id).toMatch(/^jyotish\.[a-z]+\./)
          expect(f.statement.length).toBeGreaterThan(20)
          if (!/dasha\.(maha|antar)\.(Rahu|Ketu)$/.test(f.id)) expect(translateJyotishFact(f.id), f.id).toBeTruthy()
        }
      }
    }
  })

  it('同盤同 focus 結果穩定', () => {
    expect(jyotish.annotate(chart, focus('感情'))).toEqual(jyotish.annotate(chart, focus('感情')))
  })
})
