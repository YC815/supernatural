import { describe, expect, it } from 'vitest'
import type { BirthInput, CastContext, Focus } from '@/core/types'
import { DITIANSUI, ZIPING, ditiansuiByGan, quyunByGeju, zipingByGeju } from '@/data/bazi'
import type { Gan, Geju } from '@/data/bazi'
import { bazi, gejuOf, shiShenOf, type BaziChart, type ShiShen } from './index'

/**
 * 測試對照來源與可信度（逐項標明）：
 *
 * [節氣] 紫金山天文台節氣時刻（北京時間）：2024 立春 02-04 16:27:08、驚蟄 03-05 10:22:46、
 *   清明 04-04 15:02:18（http://interesting-sky.china-vo.org/2024-solar-term/ 、新華網、科學網）；
 *   1893 大雪 12-07 04:21（毛澤東八字推算文章所載）。
 * [口訣] 五虎遁（月干）、五鼠遁（時干）、陽男陰女順行／陰男陽女逆行、三天折一年（傳統通則）。
 * [日柱錨點] 2000-01-01 為戊午日（公認萬年曆對照，並與 2024-02-10 甲辰日互相印證）。
 * [名人] 毛澤東、宋美齡的四柱與大運，取自多個命理網站轉錄的同一組公認命造（見各測試）。
 *
 * 沒有對照線上排盤程式：本專案無法程式化操作它們，也未逐站人工輸入比對。
 * 因此凡標「僅以套件輸出為準，未對照」之處，只表示套件現況，不代表經外部驗證。
 */

const ctx: CastContext = {
  rng: () => {
    throw new Error('八字排盤不得使用 rng')
  },
  now: new Date(0),
}

function input(trueSolar: string, gender: BirthInput['gender'], timeKnown = true): BirthInput {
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

function pillars(c: BaziChart): string {
  const p = c.pillars
  const fmt = (x: { gan: string; zhi: string } | null) => (x ? x.gan + x.zhi : null)
  return [fmt(p.year), fmt(p.month), fmt(p.day), fmt(p.hour)].map(String).join(' ')
}

const cast = (s: string, g: BirthInput['gender'], timeKnown = true) => bazi.cast(input(s, g, timeKnown), ctx)

describe('排盤：四柱', () => {
  /**
   * 毛澤東：1893-12-26 07:30（辰時），男。
   * 外部對照：癸巳 甲子 丁酉 甲辰（農曆網 https://m.nongli.com/bz/1125.html、
   * 豆瓣 https://www.douban.com/note/567178658/ 等搜尋結果摘要所載，未逐站開啟）。
   */
  it('毛澤東 1893-12-26 07:30 → 癸巳 甲子 丁酉 甲辰', () => {
    expect(pillars(cast('1893-12-26T07:30', 'male'))).toBe('癸巳 甲子 丁酉 甲辰')
  })

  /**
   * 宋美齡：1897-03-14 寅時，女（台灣官方出生日；命理站取丁酉 癸卯 辛未 庚寅）。
   * 外部對照：https://64gua.com/index.php?c=son&id=3080&s=book 、
   * https://www.suanzhun.net/mingrenbazi/1792.html（搜尋結果摘要所載）。
   * 出生時分不詳，04:00 為取寅時內任一時點。
   */
  it('宋美齡 1897-03-14 04:00 → 丁酉 癸卯 辛未 庚寅', () => {
    expect(pillars(cast('1897-03-14T04:00', 'female'))).toBe('丁酉 癸卯 辛未 庚寅')
  })

  /**
   * 立春前後（年柱換年）：2024 立春 02-04 16:27:08。
   * 年柱：癸卯年（前）→ 甲辰年（後）；月柱：五虎遁，癸年寅月起甲寅 → 丑月乙丑；甲年寅月起丙寅。
   * 日柱：2000-01-01 戊午錨點 + 8800 日 → 戊戌；時柱：五鼠遁，戊日子時壬子，申時庚申、酉時辛酉。
   */
  it('立春前 16:00 仍是癸卯年乙丑月；立春後 17:00 換為甲辰年丙寅月', () => {
    expect(pillars(cast('2024-02-04T16:00', 'male'))).toBe('癸卯 乙丑 戊戌 庚申')
    expect(pillars(cast('2024-02-04T17:00', 'male'))).toBe('甲辰 丙寅 戊戌 辛酉')
  })

  /**
   * 節氣交界（月柱換月）：2024 驚蟄 03-05 10:22:46。
   * 甲年：寅月丙寅 → 卯月丁卯（五虎遁）。日柱戊辰、時柱丁巳（戊日子時壬子，巳時 +5 → 丁巳）。
   */
  it('驚蟄前 10:00 是丙寅月；驚蟄後 10:30 換丁卯月；兩者年日柱相同', () => {
    expect(pillars(cast('2024-03-05T10:00', 'female'))).toBe('甲辰 丙寅 戊辰 丁巳')
    expect(pillars(cast('2024-03-05T10:30', 'female'))).toBe('甲辰 丁卯 戊辰 丁巳')
  })

  /**
   * 晚子時（sect=1，子初換日）：2024-02-10 為甲辰日（2000-01-01 戊午 + 8806 日）。
   * 22:59 仍是甲辰日、亥時乙亥（甲日子時甲子 +11）；23:30 日柱換為乙巳，
   * 時柱為乙日子時丙子。
   */
  it('23:00 起日柱換為次日、時柱按次日起子時', () => {
    expect(pillars(cast('2024-02-10T22:59', 'male'))).toBe('甲辰 丙寅 甲辰 乙亥')
    expect(pillars(cast('2024-02-10T23:30', 'male'))).toBe('甲辰 丙寅 乙巳 丙子')
    expect(pillars(cast('2024-02-10T00:30', 'male'))).toBe('甲辰 丙寅 甲辰 甲子')
  })

  /** 日柱以 2000-01-01 戊午為錨點，逐日遞進（獨立算式，不經套件）。 */
  it('日柱與「錨點 + 日數 mod 60」一致（1900–2099 抽樣 120 日）', () => {
    const GAN = '甲乙丙丁戊己庚辛壬癸'
    const ZHI = '子丑寅卯辰巳午未申酉戌亥'
    const anchor = Date.UTC(2000, 0, 1)
    let seed = 12345
    for (let i = 0; i < 120; i++) {
      seed = (seed * 1103515245 + 12345) % 2147483648
      const days = (seed % 73000) - 36500 // 約 2000 年前後各 100 年
      const d = new Date(anchor + days * 86400000)
      const idx = (((54 + days) % 60) + 60) % 60
      const expected = GAN[idx % 10] + ZHI[idx % 12]
      const s = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}T12:00`
      const c = cast(s, 'male')
      expect(c.pillars.day.gan + c.pillars.day.zhi, s).toBe(expected)
    }
  })

  /** 時柱：五鼠遁（甲己日子時甲子、乙庚丙子、丙辛戊子、丁壬庚子、戊癸壬子）。 */
  it('十二時辰的時柱符合五鼠遁（23 點以外）', () => {
    const GAN = '甲乙丙丁戊己庚辛壬癸'
    const ZHI = '子丑寅卯辰巳午未申酉戌亥'
    for (const date of ['2024-02-04', '2024-02-05', '2024-02-06', '2024-02-07', '2024-02-08']) {
      const dayGan = cast(`${date}T12:00`, 'male').pillars.day.gan
      const ziGan = (GAN.indexOf(dayGan) % 5) * 2
      for (let z = 0; z < 12; z++) {
        const hour = z === 0 ? 0 : z * 2 - 1 // 子 00:00，丑 01:00，寅 03:00 …
        const c = cast(`${date}T${String(hour).padStart(2, '0')}:30`, 'male')
        expect(c.pillars.hour!.gan + c.pillars.hour!.zhi, `${date} ${hour}:30`).toBe(
          GAN[(ziGan + z) % 10] + ZHI[z],
        )
      }
    }
  })
})

describe('排盤：十神、藏干、五行、月令', () => {
  const mao = cast('1893-12-26T07:30', 'male') // 癸巳 甲子 丁酉 甲辰，日主丁

  /** 十神定義：同我同性比肩、異性劫財；我生同性食神、異性傷官；我剋同性偏財、異性正財；剋我同性七殺、異性正官；生我同性偏印、異性正印。 */
  it('天干十神相對日主丁：癸七殺、甲正印、甲正印，日柱為日主', () => {
    expect(mao.pillars.year.ganShiShen).toBe('七殺')
    expect(mao.pillars.month.ganShiShen).toBe('正印')
    expect(mao.pillars.day.ganShiShen).toBe('日主')
    expect(mao.pillars.hour!.ganShiShen).toBe('正印')
  })

  /** 藏干表（《淵海子平》通行）：巳藏丙庚戊、子藏癸、酉藏辛、辰藏戊乙癸，依序本氣、中氣、餘氣。 */
  it('地支藏干及其十神', () => {
    const hidden = (p: { hiddenStems: { gan: string; shiShen: ShiShen; role: string }[] }) =>
      p.hiddenStems.map((h) => `${h.gan}${h.shiShen}${h.role}`)
    expect(hidden(mao.pillars.year)).toEqual(['丙劫財本氣', '庚正財中氣', '戊傷官餘氣'])
    expect(hidden(mao.pillars.month)).toEqual(['癸七殺本氣'])
    expect(hidden(mao.pillars.day)).toEqual(['辛偏財本氣'])
    expect(hidden(mao.pillars.hour!)).toEqual(['戊傷官本氣', '乙偏印中氣', '癸七殺餘氣'])
  })

  it('五行個數：天干＋藏干本氣共 8 個（木2 火2 土1 金1 水2）', () => {
    expect(mao.elements).toEqual({ 木: 2, 火: 2, 土: 1, 金: 1, 水: 2 })
  })

  it('月令：子月，本氣癸，十神七殺；日主丁火屬陰', () => {
    expect(mao.monthOrder).toEqual({ zhi: '子', benQi: '癸', shiShen: '七殺' })
    expect(mao.dayMaster).toEqual({ gan: '丁', element: '火', yang: false })
  })
})

describe('排盤：時辰不詳', () => {
  /** 以 12:00 計：四柱中時柱為 null、其餘三柱不變；大運仍排但標 approximate。僅以套件輸出為準，未對照。 */
  const c = cast('1893-12-26T07:30', 'male', false)

  it('只出三柱，時柱為 null，標 approximate', () => {
    expect(c.pillars.hour).toBeNull()
    expect(pillars(c)).toBe('癸巳 甲子 丁酉 null')
    expect(c.approximate).toBe(true)
    expect(c.timeKnown).toBe(false)
  })

  it('不論 trueSolar 的時分為何，結果相同（時分被忽略）', () => {
    expect(cast('1893-12-26T23:50', 'male', false)).toEqual(c)
  })

  it('五行只計三柱共 6 個；大運仍排前 8 步', () => {
    const total = Object.values(c.elements).reduce((a, b) => a + b, 0)
    expect(total).toBe(6)
    expect(c.daYun.steps).toHaveLength(8)
    // 12-07 04:21 大雪 → 12-26 12:00 = 19 日 7 時 39 分 → 分鐘折算 6 年 5 月 8 日 6 時
    expect(c.daYun.start).toMatchObject({ years: 6, months: 5, days: 8 })
    expect(c.approximate).toBe(true)
  })

  it('時辰已知時 approximate 為 false', () => {
    expect(cast('1893-12-26T07:30', 'male').approximate).toBe(false)
  })
})

describe('排盤：大運', () => {
  const ganzhi = (c: BaziChart) => c.daYun.steps.map((s) => s.ganZhi)

  /**
   * 毛澤東：癸（陰）年男 → 逆行。
   * 外部對照：大運 癸亥 壬戌 辛酉 庚申 己未 戊午 丁巳 丙辰（同上來源）；網傳「1900 年起運」。
   * 起運：大雪 12-07 04:21 → 12-26 07:30 = 19 日 3 時 9 分 = 27549 分鐘
   * → /4320 = 6 年餘 1629 → 4 月餘 189 → 15 日餘 9 → 18 時（獨立手算）。
   */
  it('毛澤東（陰男）逆行，6 年 4 月起運，西曆 1900 年；前 8 步干支如公認命造', () => {
    const c = cast('1893-12-26T07:30', 'male')
    expect(c.daYun.forward).toBe(false)
    expect(c.daYun.start).toEqual({ years: 6, months: 4, days: 15, hours: 18 })
    expect(ganzhi(c)).toEqual(['癸亥', '壬戌', '辛酉', '庚申', '己未', '戊午', '丁巳', '丙辰'])
    expect(c.daYun.steps[0]).toMatchObject({ index: 1, startYear: 1900, endYear: 1909, startAge: 8, endAge: 17 })
    expect(c.daYun.steps[7]).toMatchObject({ index: 8, startYear: 1970, endYear: 1979 })
  })

  /**
   * 宋美齡：丁（陰）年女 → 順行；首步甲辰、7 歲起運（來源同上）。
   * 套件算得 7 年 2 月起運；來源的「7 歲」為取整，不影響首步干支與整數歲。
   */
  it('宋美齡（陰女）順行，甲辰起，7 年起運', () => {
    const c = cast('1897-03-14T04:00', 'female')
    expect(c.daYun.forward).toBe(true)
    expect(ganzhi(c).slice(0, 3)).toEqual(['甲辰', '乙巳', '丙午'])
    expect(c.daYun.start.years).toBe(7)
    expect(c.daYun.steps[0].startYear).toBe(1904)
  })

  /**
   * 同一時刻（2024-03-20 12:00，甲辰陽年、丁卯月）男女各一：
   * 男順行，下一個節清明 04-04 15:02:18 → 15 日 3 時 2 分 = 21782 分鐘
   *   → 5 年（21600）餘 182 → 0 月 → 15 日餘 2 → 4 時（手算，忽略秒）。
   * 女逆行，上一個節驚蟄 03-05 10:22:46 → 15 日 1 時 37 分 = 21697 分鐘
   *   → 5 年餘 97 → 0 月 → 8 日餘 1 → 2 時。
   * 時數不測：套件把節的時刻截到分鐘（10:22:45 → 10:22），算得 98 分鐘＝4 時，與含秒手算差 1 分鐘；
   * 年、月、日三項不受影響。
   * 大運干支按月柱丁卯順／逆推。
   */
  it('甲年男順行、女逆行，起運歲數依到節分鐘數折算', () => {
    const male = cast('2024-03-20T12:00', 'male')
    expect(male.daYun.forward).toBe(true)
    expect(male.daYun.start).toMatchObject({ years: 5, months: 0, days: 15 })
    expect(ganzhi(male)).toEqual(['戊辰', '己巳', '庚午', '辛未', '壬申', '癸酉', '甲戌', '乙亥'])
    expect(male.daYun.steps[0]).toMatchObject({ startYear: 2029, endYear: 2038, startAge: 6, endAge: 15 })

    const female = cast('2024-03-20T12:00', 'female')
    expect(female.daYun.forward).toBe(false)
    expect(female.daYun.start).toMatchObject({ years: 5, months: 0, days: 8 })
    expect(ganzhi(female)).toEqual(['丙寅', '乙丑', '甲子', '癸亥', '壬戌', '辛酉', '庚申', '己未'])
  })

  it('每步大運 10 年，首尾相接', () => {
    const c = cast('2024-03-20T12:00', 'male')
    for (const [i, s] of c.daYun.steps.entries()) {
      expect(s.endYear - s.startYear).toBe(9)
      expect(s.endAge - s.startAge).toBe(9)
      if (i > 0) expect(s.startYear).toBe(c.daYun.steps[i - 1].endYear + 1)
    }
  })
})

describe('chart 與 engine 契約', () => {
  it('可 JSON 序列化且無損', () => {
    const c = cast('1893-12-26T07:30', 'male')
    expect(JSON.parse(JSON.stringify(c))).toEqual(c)
  })

  it('排盤是純函式：同輸入同輸出，且不碰 rng', () => {
    // ctx.rng 一呼叫就丟錯；能跑完即證明沒用到
    expect(cast('2024-03-20T12:00', 'female')).toEqual(cast('2024-03-20T12:00', 'female'))
  })

  it('engine 中繼資料與 school', () => {
    expect(bazi.id).toBe('bazi')
    expect(bazi.kind).toBe('natal')
    expect(bazi.version).toBe('1.1.0')
    expect(bazi.school.library).toBe('lunar-javascript')
    expect(bazi.school.solarTime).toBe('真太陽時')
    for (const k of ['lateZi', 'yun', 'geju', 'quyun', 'elements'] as const) {
      expect(bazi.school[k].length).toBeGreaterThan(0)
    }
  })

  it('trueSolar 格式錯誤時丟錯', () => {
    expect(() => cast('1893-12-26 07:30', 'male')).toThrow(/trueSolar/)
  })
})

describe('annotate', () => {
  const focus: Focus = { topic: '事業', timeframe: '今年' }
  const base = cast('1893-12-26T07:30', 'male')

  it('毛澤東：丁火日主 → 滴天髓丁火；子月七殺 → 偏官格；id 唯一、statement 等於資料原文', () => {
    const facts = bazi.annotate(base, focus)
    expect(facts.map((f) => f.id)).toEqual(['bazi.daymaster.丁', 'bazi.geju.偏官格', 'bazi.geju.偏官格.yun'])
    expect(new Set(facts.map((f) => f.id)).size).toBe(facts.length)

    expect(facts[0]).toEqual({
      id: 'bazi.daymaster.丁',
      statement: ditiansuiByGan('丁').text,
      source: '滴天髓·天干·丁',
      polarity: null,
      topics: ['事業'],
    })
    expect(facts[1]).toEqual({
      id: 'bazi.geju.偏官格',
      statement: zipingByGeju('偏官格').text,
      source: '子平真詮·論偏官',
      polarity: null,
      topics: ['事業'],
    })
    expect(facts[2]).toEqual({
      id: 'bazi.geju.偏官格.yun',
      statement: quyunByGeju('偏官格').text,
      source: '子平真詮·論偏官取運',
      polarity: null,
      topics: ['事業'],
    })
  })

  it('topics 跟隨 focus', () => {
    for (const f of bazi.annotate(base, { topic: '感情', timeframe: '不限' })) {
      expect(f.topics).toEqual(['感情'])
    }
  })

  // 十神 → 格局對照表（本專案簡化：只看月令本氣，不看透干、不論變格）
  const GEJU_EXPECTED: Record<ShiShen, { yang: Geju; yin: Geju }> = {
    正官: { yang: '正官格', yin: '正官格' },
    正財: { yang: '財格', yin: '財格' },
    偏財: { yang: '財格', yin: '財格' },
    正印: { yang: '印格', yin: '印格' },
    偏印: { yang: '印格', yin: '印格' },
    食神: { yang: '食神格', yin: '食神格' },
    七殺: { yang: '偏官格', yin: '偏官格' },
    傷官: { yang: '傷官格', yin: '傷官格' },
    比肩: { yang: '建祿月劫', yin: '建祿月劫' },
    劫財: { yang: '陽刃格', yin: '建祿月劫' },
  }

  function withOverrides(gan: Gan, shiShen: ShiShen): BaziChart {
    const yang = '甲丙戊庚壬'.includes(gan)
    return {
      ...base,
      dayMaster: { gan, element: DITIANSUI.find((e) => e.gan === gan)!.element, yang },
      monthOrder: { ...base.monthOrder, shiShen },
    }
  }

  it('遍歷 10 日干 × 10 月令十神：格局對照表正確，且每筆都查得到資料原文', () => {
    const seen = new Set<Geju>()
    for (const e of DITIANSUI) {
      for (const [shiShen, expected] of Object.entries(GEJU_EXPECTED) as [ShiShen, { yang: Geju; yin: Geju }][]) {
        const chart = withOverrides(e.gan, shiShen)
        const geju = gejuOf(chart)
        expect(geju, `${e.gan}日 月令${shiShen}`).toBe(chart.dayMaster.yang ? expected.yang : expected.yin)
        seen.add(geju)

        const facts = bazi.annotate(chart, focus)
        expect(facts).toHaveLength(3)
        expect(facts[0].statement).toBe(e.text)
        expect(facts[1].statement).toBe(zipingByGeju(geju).text)
        expect(facts[1].source).toBe(`子平真詮·${zipingByGeju(geju).chapter}`)
        expect(facts[2].id).toBe(`bazi.geju.${geju}.yun`)
        expect(facts[2].statement).toBe(quyunByGeju(geju).text)
        expect(facts[2].source).toBe(`子平真詮·${quyunByGeju(geju).chapter}`)
      }
    }
    // 八格全數被涵蓋
    expect([...seen].sort()).toEqual(ZIPING.map((z) => z.geju).sort())
  })

  it('十干各自對應滴天髓一段，id 與 source 格式固定', () => {
    for (const e of DITIANSUI) {
      const [dm] = bazi.annotate(withOverrides(e.gan, '正官'), focus)
      expect(dm.id).toBe(`bazi.daymaster.${e.gan}`)
      expect(dm.source).toBe(`滴天髓·天干·${e.gan}`)
    }
  })
})

describe('大運十神', () => {
  it('shiShenOf 與 lunar-javascript 的 LunarUtil.SHI_SHEN 表 100 組全同（繁簡轉換後）', async () => {
    const { LunarUtil } = (await import('lunar-javascript')) as unknown as {
      LunarUtil: { SHI_SHEN: Record<string, string> }
    }
    const trad: Record<string, string> = { 劫财: '劫財', 伤官: '傷官', 偏财: '偏財', 正财: '正財', 七杀: '七殺' }
    const gans = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const
    for (const a of gans) {
      for (const b of gans) {
        const expected = LunarUtil.SHI_SHEN[a + b]
        expect(shiShenOf(a, b)).toBe(trad[expected] ?? expected)
      }
    }
  })

  it('毛澤東（丁火日主）大運 癸亥 壬戌 辛酉 庚申 → 七殺 正官 偏財 正財', () => {
    const c = cast('1893-12-26T07:30', 'male')
    expect(c.daYun.steps.slice(0, 4).map((s) => s.ganShiShen)).toEqual(['七殺', '正官', '偏財', '正財'])
  })
})
