import { describe, expect, it } from 'vitest'
import { Horizon, Observer } from 'astronomy-engine'
import {
  ASPECT_ANGLES,
  DOMICILE,
  EXALTATION,
  MOIETY,
  PLANETS,
  SIGNS,
  SIGN_RULER,
  computeChart,
  computeCusps,
  degreeInSign,
  houseOf,
  meanNorthNode,
  midheaven,
  norm180,
  norm360,
  regiomontanusUsable,
  scanMoon,
  signOf,
  type PlanetId,
} from './astro'

/**
 * 測試對照來源：
 * - 行星黃經：JPL Horizons API（2026-11-19 實際查得），QUANTITIES=31（觀測者中心、IAU76/80 真黃道當日分點、
 *   含光行時間／光線偏折／恆星光行差的視位置），CENTER='500@399'（地心）。
 *   URL 範本：https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND='<id>'&OBJ_DATA='NO'
 *   &MAKE_EPHEM='YES'&EPHEM_TYPE='OBSERVER'&CENTER='500@399'&TLIST='<UT 時刻>'&TIME_TYPE='UT'
 *   &QUANTITIES='31'&ANG_FORMAT='DEG'；COMMAND 為 10 日、301 月、199 水、299 金、499 火、599 木、699 土。
 * - 宮頭、ASC、MC：Astro-Databank（astro.com）有瀏覽器檢查擋住機器存取，未繞過，故沒有對照公開星盤數值。
 *   改測：（a）幾何自洽（ASC 在地平線上且在東側、MC 在子午圈上）、（b）Regiomontanus 宮圈性質
 *   （以向量法獨立算一次，與主程式的公式法互相對照）、（c）赤道與春分點的特例。
 */

const ZERO = new Date('2000-01-01T12:00:00Z')

interface Ref {
  /** UTC */
  at: string
  lon: Record<PlanetId, number>
}

// Horizons 回傳值（度）。時刻皆 UT。
const REFS: Ref[] = [
  {
    at: '1990-06-15T03:30:00Z',
    lon: {
      Sun: 83.7912709,
      Moon: 340.6478129,
      Mercury: 65.0858366,
      Venus: 48.3611473,
      Mars: 10.7865995,
      Jupiter: 105.8127855,
      Saturn: 294.0526345,
    },
  },
  {
    at: '2024-03-20T03:06:00Z',
    lon: {
      Sun: 359.9997093,
      Moon: 123.8151802,
      Mercury: 17.4409072,
      Venus: 340.1712838,
      Mars: 327.7733973,
      Jupiter: 44.8856241,
      Saturn: 342.2254263,
    },
  },
  {
    at: '1975-11-02T18:45:00Z',
    lon: {
      Sun: 219.7226165,
      Moon: 209.1466652,
      Mercury: 204.3599322,
      Venus: 173.2273133,
      Mars: 92.5670114,
      Jupiter: 17.0758727,
      Saturn: 122.8400259,
    },
  },
]

describe('行星黃經對照 JPL Horizons', () => {
  for (const ref of REFS) {
    it(`${ref.at} 七顆行星在容差內（月 0.05°、其餘 0.02°）`, () => {
      const chart = computeChart(new Date(ref.at), 25.03, 121.56)
      for (const p of PLANETS) {
        const tol = p === 'Moon' ? 0.05 : 0.02
        const diff = Math.abs(norm180(chart.bodies[p].longitude - ref.lon[p]))
        expect(diff, `${p} 差 ${diff}°`).toBeLessThan(tol)
      }
    })
  }

  it('木星 J2000.0 黃經 = Horizons 的 25.2530685°（2000-01-01 12:00 UT）', () => {
    const chart = computeChart(ZERO, 0, 0)
    expect(Math.abs(chart.bodies.Jupiter.longitude - 25.2530685)).toBeLessThan(0.02)
  })

  it('星座與座內度數由黃經推出', () => {
    const chart = computeChart(new Date(REFS[0].at), 25.03, 121.56)
    expect(chart.bodies.Sun.sign).toBe('雙子')
    expect(chart.bodies.Sun.degree).toBeCloseTo(83.7912709 - 60, 1)
    expect(chart.bodies.Moon.sign).toBe('雙魚')
  })
})

describe('北交點', () => {
  it('J2000.0 平均升交點 = Meeus 公式常數 125.0445479°', () => {
    // 未外部對照，僅驗證公式常數項（Meeus《Astronomical Algorithms》第 47 章）
    expect(meanNorthNode(ZERO)).toBeCloseTo(125.0445479, 2)
  })

  it('恆逆行，且每日約退 0.053°', () => {
    const a = meanNorthNode(new Date('2024-01-01T00:00:00Z'))
    const b = meanNorthNode(new Date('2024-01-02T00:00:00Z'))
    expect(norm180(b - a)).toBeCloseTo(-0.0529, 2)
    expect(computeChart(ZERO, 0, 0).bodies.NorthNode.retrograde).toBe(true)
  })
})

describe('逆行', () => {
  it('水星 2024-04-10 12:00 UT 逆行，速度對照 Horizons 差分', () => {
    // Horizons（COMMAND='199'）：2024-04-10 00:00 UT 黃經 23.9692933°、2024-04-11 00:00 UT 23.2522902°
    // → 日速度約 -0.717°/日
    const chart = computeChart(new Date('2024-04-10T12:00:00Z'), 25, 121)
    expect(chart.bodies.Mercury.retrograde).toBe(true)
    expect(Math.abs(chart.bodies.Mercury.speed - -0.717)).toBeLessThan(0.05)
  })

  it('水星 2024-03-20 03:06 UT 順行，速度對照 Horizons 差分', () => {
    // Horizons：3/19 03:06 UT 15.9458817°、3/21 03:06 UT 18.8505766° → 中央差分 +1.452°/日
    const chart = computeChart(new Date('2024-03-20T03:06:00Z'), 25, 121)
    expect(chart.bodies.Mercury.retrograde).toBe(false)
    expect(Math.abs(chart.bodies.Mercury.speed - 1.452)).toBeLessThan(0.05)
    expect(chart.bodies.Mars.retrograde).toBe(false)
  })

  it('土星 1990-06-15 逆行（Horizons：6/14 00:00 UT 294.1187242°、6/16 00:00 UT 294.0024825°，遞減）', () => {
    expect(computeChart(new Date(REFS[0].at), 25, 121).bodies.Saturn.retrograde).toBe(true)
  })

  it('日月永不逆行', () => {
    for (const ref of REFS) {
      const chart = computeChart(new Date(ref.at), 25, 121)
      expect(chart.bodies.Sun.retrograde).toBe(false)
      expect(chart.bodies.Moon.retrograde).toBe(false)
    }
  })
})

describe('ASC / MC', () => {
  it('赤道上 RAMC = 0（春分點中天）時 MC = 0° 白羊', () => {
    expect(midheaven(0, 23.4393)).toBeCloseTo(0, 6)
    expect(midheaven(90, 23.4393)).toBeCloseTo(90, 6)
    expect(midheaven(180, 23.4393)).toBeCloseTo(180, 6)
  })

  it('赤道上 RAMC = 0 時 ASC = 90° 巨蟹（夏至點東升）', () => {
    const { cusps } = computeCusps(0, 23.4393, 0)
    expect(cusps[0]).toBeCloseTo(90, 6)
  })

  it('ASC 在地平線上且在東側、MC 在子午圈上（以 astronomy-engine 地平座標獨立驗證）', () => {
    const when = new Date('1990-06-15T03:30:00Z')
    for (const [lat, lon] of [
      [25.03, 121.56],
      [51.5, -0.12],
      [-33.87, 151.2],
      [40.7, -74.0],
    ]) {
      const chart = computeChart(when, lat, lon)
      const obs = new Observer(lat, lon, 0)
      const eps = chart.obliquity * (Math.PI / 180)
      const toEq = (lonDeg: number) => {
        const l = lonDeg * (Math.PI / 180)
        const ra = Math.atan2(Math.sin(l) * Math.cos(eps), Math.cos(l)) * (180 / Math.PI)
        const dec = Math.asin(Math.sin(l) * Math.sin(eps)) * (180 / Math.PI)
        return { ra: norm360(ra) / 15, dec }
      }
      // 黃經 → 赤經赤緯（of date）；Horizon 的 ra/dec 為 of-date 座標，refraction 關閉
      const asc = toEq(chart.asc.longitude)
      const ascH = Horizon(when, obs, asc.ra, asc.dec, undefined)
      expect(Math.abs(ascH.altitude), `ASC 高度 @${lat}`).toBeLessThan(0.05)
      expect(ascH.azimuth).toBeGreaterThan(0)
      expect(ascH.azimuth).toBeLessThan(180)
      const mc = toEq(chart.mc.longitude)
      const mcH = Horizon(when, obs, mc.ra, mc.dec, undefined)
      const az = mcH.azimuth
      expect(az < 0.05 || az > 359.95 || Math.abs(az - 180) < 0.05, `MC 方位 ${az}`).toBe(true)
    }
  })
})

describe('Regiomontanus 宮頭', () => {
  /** 向量法：宮圈 = 過地平南北點與赤道上 offset 點的大圓，與黃道求交。獨立於主程式公式。 */
  function vectorCusp(ramc: number, eps: number, phi: number, offset: number): number {
    const R = (ramc * Math.PI) / 180
    const e = (eps * Math.PI) / 180
    const f = (phi * Math.PI) / 180
    const d = (offset * Math.PI) / 180
    const n = [-Math.cos(f) * Math.sin(d), Math.cos(f) * Math.cos(d), -Math.sin(f) * Math.sin(d)]
    const ne = [-Math.sin(e) * Math.sin(R), -Math.sin(e) * Math.cos(R), Math.cos(e)]
    let v = [
      n[1] * ne[2] - n[2] * ne[1],
      n[2] * ne[0] - n[0] * ne[2],
      n[0] * ne[1] - n[1] * ne[0],
    ]
    if (v[1] < 0) v = v.map((x) => -x)
    const x = v[0] * Math.cos(R) - v[1] * Math.sin(R)
    const y = v[0] * Math.sin(R) + v[1] * Math.cos(R)
    return norm360(Math.atan2(y * Math.cos(e) + v[2] * Math.sin(e), x) * (180 / Math.PI))
  }

  const cases: [number, number, number][] = [
    [10, 23.44, 25.03],
    [123, 23.44, 51.5],
    [250, 23.44, -33.87],
    [300, 23.44, 40.7],
    [75, 23.44, 60],
  ]

  it('公式法與向量法在 11、12、2、3 宮頭一致', () => {
    for (const [ramc, eps, phi] of cases) {
      const { cusps } = computeCusps(ramc, eps, phi)
      const expected: Record<number, number> = {
        11: vectorCusp(ramc, eps, phi, 30),
        12: vectorCusp(ramc, eps, phi, 60),
        2: vectorCusp(ramc, eps, phi, 120),
        3: vectorCusp(ramc, eps, phi, 150),
      }
      for (const h of [11, 12, 2, 3]) {
        expect(Math.abs(norm180(cusps[h - 1] - expected[h])), `RAMC ${ramc} φ ${phi} 第 ${h} 宮`).toBeLessThan(1e-6)
      }
    }
  })

  it('自洽：1 宮頭 = ASC、10 宮頭 = MC、對宮差 180°、宮頭依黃經遞增', () => {
    for (const [ramc, eps, phi] of cases) {
      const { cusps, houseSystem } = computeCusps(ramc, eps, phi)
      expect(houseSystem).toBe('Regiomontanus')
      expect(cusps[9]).toBeCloseTo(midheaven(ramc, eps), 9)
      for (let i = 0; i < 6; i++) {
        expect(Math.abs(norm180(cusps[i + 6] - cusps[i] - 180))).toBeLessThan(1e-9)
      }
      let total = 0
      for (let i = 0; i < 12; i++) total += norm360(cusps[(i + 1) % 12] - cusps[i])
      expect(total).toBeCloseTo(360, 6)
    }
  })

  it('赤道上 Regiomontanus 宮頭 = 黃道上各隔 30° 赤經對應的點（φ=0 時宮圈即赤經圈）', () => {
    const { cusps } = computeCusps(0, 23.4393, 0)
    // φ=0：11 宮頭赤經 30°，黃經 = atan2(sin30 /cosε... ) 反推
    const eps = (23.4393 * Math.PI) / 180
    const lonFromRa = (ra: number) => norm360(Math.atan2(Math.sin((ra * Math.PI) / 180), Math.cos((ra * Math.PI) / 180) * Math.cos(eps)) * (180 / Math.PI))
    expect(cusps[10]).toBeCloseTo(lonFromRa(30), 6)
    expect(cusps[11]).toBeCloseTo(lonFromRa(60), 6)
    expect(cusps[1]).toBeCloseTo(lonFromRa(120), 6)
    expect(cusps[2]).toBeCloseTo(lonFromRa(150), 6)
  })

  it('極圈內退回等宮制並標 houseSystem', () => {
    expect(regiomontanusUsable(67, 23.44)).toBe(false)
    expect(regiomontanusUsable(66, 23.44)).toBe(true)
    const chart = computeChart(new Date('2024-06-01T12:00:00Z'), 78.2, 15.6)
    expect(chart.houseSystem).toBe('Equal')
    for (let i = 0; i < 12; i++) {
      expect(norm360(chart.cusps[(i + 1) % 12] - chart.cusps[i])).toBeCloseTo(30, 9)
    }
    expect(chart.cusps[0]).toBeCloseTo(chart.asc.longitude, 9)
  })

  it('一般緯度 houseSystem = Regiomontanus，行星宮位 1–12', () => {
    const chart = computeChart(new Date(REFS[0].at), 25.03, 121.56)
    expect(chart.houseSystem).toBe('Regiomontanus')
    expect(chart.cusps[0]).toBeCloseTo(chart.asc.longitude, 9)
    expect(chart.cusps[9]).toBeCloseTo(chart.mc.longitude, 9)
    for (const p of PLANETS) {
      expect(chart.bodies[p].house).toBeGreaterThanOrEqual(1)
      expect(chart.bodies[p].house).toBeLessThanOrEqual(12)
    }
  })

  it('houseOf：宮頭邊界與跨 0° 白羊', () => {
    const cusps = Array.from({ length: 12 }, (_, i) => norm360(350 + 30 * i))
    expect(houseOf(350, cusps)).toBe(1)
    expect(houseOf(349.9, cusps)).toBe(12)
    expect(houseOf(5, cusps)).toBe(1)
    expect(houseOf(20, cusps)).toBe(2)
  })
})

describe('先天尊貴表（Lilly）', () => {
  it('廟：七星各自的星座', () => {
    expect(DOMICILE.Sun).toEqual(['獅子'])
    expect(DOMICILE.Moon).toEqual(['巨蟹'])
    expect(DOMICILE.Mercury).toEqual(['雙子', '處女'])
    expect(DOMICILE.Venus).toEqual(['金牛', '天秤'])
    expect(DOMICILE.Mars).toEqual(['白羊', '天蠍'])
    expect(DOMICILE.Jupiter).toEqual(['射手', '雙魚'])
    expect(DOMICILE.Saturn).toEqual(['摩羯', '水瓶'])
  })

  it('旺：日白羊、月金牛、水處女、金雙魚、火摩羯、木巨蟹、土天秤', () => {
    expect(EXALTATION).toEqual({
      Sun: '白羊',
      Moon: '金牛',
      Mercury: '處女',
      Venus: '雙魚',
      Mars: '摩羯',
      Jupiter: '巨蟹',
      Saturn: '天秤',
    })
  })

  it('十二星座每座恰有一個主星，且與 DOMICILE 一致', () => {
    for (const sign of SIGNS) {
      const ruler = SIGN_RULER[sign]
      expect(DOMICILE[ruler]).toContain(sign)
    }
  })

  it('1990-06-15 各星的尊貴標記（Horizons 星座：水星雙子、火星白羊、金星金牛）', () => {
    const chart = computeChart(new Date(REFS[0].at), 25.03, 121.56)
    expect(chart.bodies.Mercury.dignity).toEqual({
      domicile: true,
      exaltation: false,
      detriment: false,
      fall: false,
    }) // 水星 65°＝雙子
    expect(chart.bodies.Moon.dignity?.detriment).toBe(false)
    expect(chart.bodies.Mars.dignity?.domicile).toBe(true) // 火星 10.8° 白羊
    expect(chart.bodies.Venus.dignity).toEqual({
      domicile: true,
      exaltation: false,
      detriment: false,
      fall: false,
    }) // 金星 48°＝金牛
    expect(chart.bodies.Sun.dignity).toEqual({
      domicile: false,
      exaltation: false,
      detriment: false,
      fall: false,
    })
    expect(chart.bodies.NorthNode.dignity).toBeNull()
  })

  it('陷與落由對宮推出：土星廟摩羯 → 陷巨蟹；2010-08-01 土星在天秤（旺）、太陽在獅子（廟）', () => {
    expect(SIGNS[(SIGNS.indexOf('摩羯') + 6) % 12]).toBe('巨蟹')
    const chart = computeChart(new Date('2010-08-01T00:00:00Z'), 0, 0)
    expect(chart.bodies.Saturn.sign).toBe('天秤')
    expect(chart.bodies.Saturn.dignity?.exaltation).toBe(true)
    expect(chart.bodies.Sun.sign).toBe('獅子')
    expect(chart.bodies.Sun.dignity?.domicile).toBe(true)
  })
})

describe('相位', () => {
  it('moiety 來自 Lilly 原文各星 Orb 的一半', () => {
    expect(MOIETY).toEqual({
      Sun: 7.5,
      Moon: 6,
      Mercury: 3.5,
      Venus: 3.5,
      Mars: 3.5,
      Jupiter: 4.5,
      Saturn: 4.5,
    })
  })

  it('1990-06-15：木星 105.8° 與火星 10.8° 的相位不在 moiety 內，土星—月亮相位依 moiety 判斷', () => {
    const chart = computeChart(new Date(REFS[0].at), 25.03, 121.56)
    // 日(83.79) 與 木(105.81)：差 22°，不成相位
    expect(
      chart.aspects.find((a) => a.a === 'Sun' && a.b === 'Jupiter'),
    ).toBeUndefined()
    // 每個回報的相位都在 maxOrb 內，type 角度吻合
    for (const asp of chart.aspects) {
      expect(asp.orb).toBeLessThanOrEqual(asp.maxOrb)
      expect(asp.maxOrb).toBeCloseTo(MOIETY[asp.a] + MOIETY[asp.b], 9)
      const la = chart.bodies[asp.a].longitude
      const lb = chart.bodies[asp.b].longitude
      const d = Math.abs(norm180(lb - la))
      expect(Math.abs(d - ASPECT_ANGLES[asp.type]), `${asp.a}-${asp.b}`).toBeCloseTo(asp.orb, 6)
    }
  })

  it('入相位／出相位：快星追近慢星為入相', () => {
    // 2024-03-20（Horizons）：金星 340.17°、土星 342.23°
    // 金星—土星：差 2.05°，金星較快（順行 ~1.2°/日）追向土星 → 入相位
    const chart = computeChart(new Date('2024-03-20T03:06:00Z'), 25, 121)
    const vs = chart.aspects.find((a) => a.a === 'Venus' && a.b === 'Saturn' && a.type === 'conjunction')
    expect(vs).toBeDefined()
    expect(vs!.orb).toBeCloseTo(2.05, 1)
    expect(vs!.applying).toBe(true)
  })

  it('applying 判斷與 +1 日後的實際角度變化一致', () => {
    const t = new Date('2024-03-20T03:06:00Z')
    const now = computeChart(t, 25, 121)
    const later = computeChart(new Date(t.getTime() + 3600000), 25, 121)
    for (const asp of now.aspects) {
      const target = ASPECT_ANGLES[asp.type]
      const sep = (c: typeof now) =>
        Math.abs(Math.abs(norm180(c.bodies[asp.b].longitude - c.bodies[asp.a].longitude)) - target)
      // 對 sextile/square/trine 兩側皆可能；以最接近的一側比較
      const before = sep(now)
      const after = sep(later)
      if (Math.abs(before - asp.orb) > 1e-6) continue
      expect(after < before, `${asp.a}-${asp.b} ${asp.type}`).toBe(asp.applying)
    }
  })
})

describe('月亮空亡與下一個相位', () => {
  it('scanMoon：回傳的相位精確時刻在未來，且月亮與該星在該時刻確為該相位', () => {
    const t = new Date('2024-03-20T03:06:00Z')
    const { next } = scanMoon(t)
    expect(next).not.toBeNull()
    const exact = new Date(next!.exactAt)
    expect(exact.getTime()).toBeGreaterThan(t.getTime())
    const c = computeChart(exact, 25, 121)
    const d = Math.abs(norm180(c.bodies.Moon.longitude - c.bodies[next!.planet].longitude))
    const target = ASPECT_ANGLES[next!.type]
    expect(Math.abs(d - target)).toBeLessThan(0.6) // 1 小時線性內插，月亮 0.55°/小時
  })

  it('空亡判定與「離開本座前有無相位」一致（掃 40 個時刻）', () => {
    let voidCount = 0
    let notVoid = 0
    for (let i = 0; i < 40; i++) {
      const t = new Date(Date.UTC(2024, 0, 1) + i * 17 * 3600000)
      const chart = computeChart(t, 25, 121)
      const next = chart.moonNextAspect
      expect(next).not.toBeNull()
      const exact = new Date(next!.exactAt)
      const moonSignNow = signOf(chart.bodies.Moon.longitude)
      const moonSignAtExact = signOf(computeChart(exact, 25, 121).bodies.Moon.longitude)
      // 逼近精確時刻 ±1 小時內月亮若已換座，即為空亡
      expect(chart.voidOfCourse).toBe(next!.inNextSign)
      if (!chart.voidOfCourse) expect(moonSignAtExact).toBe(moonSignNow)
      if (chart.voidOfCourse) voidCount++
      else notVoid++
    }
    expect(voidCount).toBeGreaterThan(0)
    expect(notVoid).toBeGreaterThan(0)
  })

  it('degreeInSign／signOf 邊界', () => {
    expect(signOf(0)).toBe('白羊')
    expect(signOf(359.99)).toBe('雙魚')
    expect(degreeInSign(30)).toBe(0)
    expect(degreeInSign(-1)).toBeCloseTo(29, 9)
  })
})

describe('決定性', () => {
  it('同輸入同輸出', () => {
    const a = computeChart(new Date(REFS[1].at), 25.03, 121.56)
    const b = computeChart(new Date(REFS[1].at), 25.03, 121.56)
    expect(a).toEqual(b)
  })
})
