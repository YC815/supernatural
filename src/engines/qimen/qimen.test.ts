import { describe, expect, it } from 'vitest'
import type { CastContext, Focus, QuestionInput, Topic } from '@/core/types'
import { translateFact } from '@/data/qimen/translations'
import { chartPatterns, juOf, palacePatterns, plateFromJu, qimen, yuanOf } from './index'
import type { QimenChart, QimenPalace, QimenPlate } from './index'

/**
 * 測試對照來源：
 * - 《奇門遁甲統宗》（維基文庫 https://zh.wikisource.org/wiki/奇門遁甲統宗 ，revision 1378608）
 *   · 卷一「陰陽二遁順逆起例」局數歌訣：冬至驚蟄一七四、夏至白露九三六…
 *   · 卷二「陽遁」「陰遁」：一局甲子戊起坎一…丁兌七、丙艮八、乙離九；九局甲子戊起離九…丁震三、丙坤二、乙坎一
 *   · 卷二「定三元法」：符頭地支子午卯酉上元、寅申巳亥中元、辰戌丑未下元
 *   · 卷二「值符加時干法」：陽遁一局乙丑時天蓬加九宮、丙寅時加八宮；甲子時伏吟
 *   · 卷二「值使加時支法」：陽遁一局丑時休門加二宮、寅時三宮、卯時四宮；陰遁九局甲子時景門在九宮、丑時八宮
 *   · 卷三局例：「陽二局乙庚日戊寅時，甲戌值符加二宮，傷門值使加七宮，上臨騰蛇」
 *     （同例後文「丁加癸」是飛盤天盤，轉盤不適用，只比對值符、值使、八神三項）
 * - 日干支：以 1949-10-01 為甲子日，用儒略日數差 mod 60 獨立推算（不經 lunar-javascript）。
 * - 時干支：五鼠遁（甲己還加甲、乙庚丙作初、丙辛從戊起、丁壬庚子居、戊癸何方發，壬子是真途）。
 * - 節氣日期：香港天文台《二十四節氣》表（2024 雨水 2/19、小暑 7/6、寒露 10/8、冬至 12/21；2024 夏至 6/21 04:51 北京時間）。
 * - 九宮全盤：依上列規則手算（轉盤：九星、八門沿坎艮震巽離坤兌乾環移位；八神陽順陰逆）。
 */

const ctx: CastContext = {
  rng: () => {
    throw new Error('奇門不得使用 ctx.rng')
  },
  now: new Date(0),
}

function ask(askedAt: string, timezone = 'Asia/Taipei'): QuestionInput {
  return { text: '測試', topic: '事業', timeframe: '不限', askedAt, latitude: 25, longitude: 121.5, timezone }
}

/** 以 1949-10-01 甲子日為基準的日干支（儒略日數差） */
function dayGanzhiByJdn(y: number, m: number, d: number): string {
  const jdn = (yy: number, mm: number, dd: number) => Date.UTC(yy, mm - 1, dd) / 86400000
  const i = (((jdn(y, m, d) - jdn(1949, 10, 1)) % 60) + 60) % 60
  return '甲乙丙丁戊己庚辛壬癸'[i % 10] + '子丑寅卯辰巳午未申酉戌亥'[i % 12]
}

/** 宮 → '天盤干/地盤干 星 門 神'，方便整盤比對 */
function grid(p: QimenPlate): Record<number, string> {
  return Object.fromEntries(
    p.palaces.map((x) => [x.palace, `${x.heaven.join('')}/${x.earth.join('')} ${x.stars[0] ?? ''} ${x.door ?? ''} ${x.god ?? ''}`.trim()]),
  )
}

describe('局數與三元（拆補法）', () => {
  it('局數歌訣（統宗卷一）', () => {
    expect(juOf('冬至', '上元')).toEqual({ dun: '陽', ju: 1 })
    expect(juOf('驚蟄', '下元')).toEqual({ dun: '陽', ju: 4 })
    expect(juOf('芒種', '中元')).toEqual({ dun: '陽', ju: 3 })
    expect(juOf('夏至', '上元')).toEqual({ dun: '陰', ju: 9 })
    expect(juOf('寒露', '中元')).toEqual({ dun: '陰', ju: 9 })
    expect(juOf('大雪', '下元')).toEqual({ dun: '陰', ju: 1 })
  })

  it('符頭定元：子午卯酉上元、寅申巳亥中元、辰戌丑未下元', () => {
    expect(yuanOf('甲子')).toEqual({ futou: '甲子', yuan: '上元' })
    expect(yuanOf('戊辰')).toEqual({ futou: '甲子', yuan: '上元' })
    expect(yuanOf('己巳')).toEqual({ futou: '己巳', yuan: '中元' })
    expect(yuanOf('甲戌')).toEqual({ futou: '甲戌', yuan: '下元' })
    expect(yuanOf('庚辰')).toEqual({ futou: '己卯', yuan: '上元' })
    expect(yuanOf('丁巳')).toEqual({ futou: '甲寅', yuan: '中元' })
    expect(yuanOf('癸亥')).toEqual({ futou: '己未', yuan: '下元' })
  })
})

describe('plateFromJu（統宗局例）', () => {
  it('陽遁一局、陰遁九局地盤', () => {
    const yang1 = plateFromJu('陽', 1, '甲子').palaces.map((p) => p.earth[0])
    expect(yang1).toEqual(['戊', '己', '庚', '辛', '壬', '癸', '丁', '丙', '乙'])
    const yin9 = plateFromJu('陰', 9, '甲子').palaces.map((p) => p.earth[0])
    expect(yin9).toEqual(['乙', '丙', '丁', '癸', '壬', '辛', '庚', '己', '戊'])
  })

  it('陽一局：甲子時伏吟，乙丑時天蓬加九、丙寅時加八；值使休門丑二、寅三、卯四', () => {
    const jiazi = plateFromJu('陽', 1, '甲子')
    expect([jiazi.zhiFu, jiazi.zhiFuPalace, jiazi.zhiShi, jiazi.zhiShiPalace]).toEqual(['天蓬', 1, '休門', 1])
    expect(chartPatterns(jiazi)).toEqual(['伏吟'])
    expect(plateFromJu('陽', 1, '乙丑').zhiFuPalace).toBe(9)
    expect(plateFromJu('陽', 1, '乙丑').zhiShiPalace).toBe(2)
    expect(plateFromJu('陽', 1, '丙寅').zhiFuPalace).toBe(8)
    expect(plateFromJu('陽', 1, '丙寅').zhiShiPalace).toBe(3)
    expect(plateFromJu('陽', 1, '丁卯').zhiShiPalace).toBe(4)
  })

  it('陰九局：甲子時景門在九、乙丑時在八', () => {
    expect(plateFromJu('陰', 9, '甲子').zhiShiPalace).toBe(9)
    expect(plateFromJu('陰', 9, '乙丑').zhiShiPalace).toBe(8)
  })

  it('陽二局戊寅時：甲戌值符（天沖）加二宮，傷門值使加七宮，上臨螣蛇', () => {
    const p = plateFromJu('陽', 2, '戊寅')
    expect([p.xunShou, p.zhiFu, p.zhiFuPalace, p.zhiShi, p.zhiShiPalace]).toEqual(['甲戌', '天沖', 2, '傷門', 7])
    expect(p.palaces[6].god).toBe('螣蛇')
    expect(p.palaces[6].door).toBe('傷門')
  })

  it('旬首在中五：值符天禽、值使死門，皆從坤二起轉', () => {
    // 陰九局甲辰旬：壬在中五
    const p = plateFromJu('陰', 9, '戊申')
    expect([p.xunShou, p.xunYi, p.zhiFu, p.zhiShi]).toEqual(['甲辰', '壬', '天禽', '死門'])
    // 時干戊在離九 → 天芮天禽同到九；值使自中五逆數四步到坎一
    expect(p.palaces[8].stars).toEqual(['天芮', '天禽'])
    expect([p.zhiFuPalace, p.zhiShiPalace]).toEqual([9, 1])
  })
})

describe('cast：四個固定時刻（Asia/Taipei）', () => {
  it('獨立推算的日干支與 cast 一致', () => {
    expect(dayGanzhiByJdn(2024, 3, 1)).toBe('甲子')
    expect(dayGanzhiByJdn(2025, 1, 1)).toBe('庚午')
    expect(dayGanzhiByJdn(2024, 7, 15)).toBe('庚辰')
    expect(dayGanzhiByJdn(2024, 10, 20)).toBe('丁巳')
  })

  it('陽遁：2024-03-01 10:00 雨水上元陽九局，甲子日己巳時', () => {
    const c = qimen.cast(ask('2024-03-01T02:00:00Z'), ctx)
    expect([c.dayGanzhi, c.hour, c.jieqi, c.futou, c.yuan, c.dun, c.ju]).toEqual(['甲子', '己巳', '雨水', '甲子', '上元', '陽', 9])
    expect([c.xunShou, c.zhiFu, c.zhiFuPalace, c.zhiShi, c.zhiShiPalace]).toEqual(['甲子', '天英', 1, '景門', 2])
    expect(c.kong).toEqual(['戌', '亥'])
    expect([c.horse, c.horsePalace]).toEqual(['亥', 6])
    expect(grid(c)).toEqual({
      1: '戊/己 天英 開門 值符',
      2: '乙/庚癸 天任 景門 玄武',
      3: '丙/辛 天柱 生門 太陰',
      4: '丁/壬 天心 傷門 六合',
      5: '/癸',
      6: '壬/丁 天輔 驚門 九天',
      7: '辛/丙 天沖 死門 九地',
      8: '庚癸/乙 天芮 休門 螣蛇',
      9: '己/戊 天蓬 杜門 白虎',
    })
  })

  it('陽遁：2025-01-01 12:00 冬至中元陽七局，庚午日壬午時（返吟）', () => {
    const c = qimen.cast(ask('2025-01-01T04:00:00Z'), ctx)
    expect([c.dayGanzhi, c.hour, c.jieqi, c.futou, c.yuan, c.dun, c.ju]).toEqual(['庚午', '壬午', '冬至', '己巳', '中元', '陽', 7])
    expect([c.xunShou, c.zhiFu, c.zhiFuPalace, c.zhiShi, c.zhiShiPalace]).toEqual(['甲戌', '天任', 2, '生門', 7])
    expect(chartPatterns(c)).toEqual(['返吟'])
    expect(c.kong).toEqual(['申', '酉'])
    expect(c.kongPalaces).toEqual([2, 7])
    expect([c.horse, c.horsePalace]).toEqual(['申', 2])
    expect(grid(c)).toEqual({
      1: '庚/辛 天英 杜門 六合',
      2: '己/壬丙 天任 休門 值符',
      3: '戊/癸 天柱 死門 玄武',
      4: '乙/丁 天心 驚門 九地',
      5: '/丙',
      6: '丁/乙 天輔 傷門 太陰',
      7: '癸/戊 天沖 生門 螣蛇',
      8: '壬丙/己 天芮 景門 白虎',
      9: '辛/庚 天蓬 開門 九天',
    })
  })

  it('陰遁：2024-07-15 15:00 小暑上元陰八局，庚辰日甲申時（伏吟）', () => {
    const c = qimen.cast(ask('2024-07-15T07:00:00Z'), ctx)
    expect([c.dayGanzhi, c.hour, c.jieqi, c.futou, c.yuan, c.dun, c.ju]).toEqual(['庚辰', '甲申', '小暑', '己卯', '上元', '陰', 8])
    expect([c.xunShou, c.zhiFu, c.zhiFuPalace, c.zhiShi, c.zhiShiPalace]).toEqual(['甲申', '天心', 6, '開門', 6])
    expect(chartPatterns(c)).toEqual(['伏吟'])
    expect(grid(c)).toEqual({
      1: '丙/丙 天蓬 休門 九天',
      2: '丁辛/丁辛 天芮 死門 太陰',
      3: '癸/癸 天沖 傷門 玄武',
      4: '壬/壬 天輔 杜門 白虎',
      5: '/辛',
      6: '庚/庚 天心 開門 值符',
      7: '己/己 天柱 驚門 螣蛇',
      8: '戊/戊 天任 生門 九地',
      9: '乙/乙 天英 景門 六合',
    })
  })

  it('陰遁：2024-10-20 15:30 寒露中元陰九局，丁巳日戊申時（旬首壬在中五）', () => {
    const c = qimen.cast(ask('2024-10-20T07:30:00Z'), ctx)
    expect([c.dayGanzhi, c.hour, c.jieqi, c.futou, c.yuan, c.dun, c.ju]).toEqual(['丁巳', '戊申', '寒露', '甲寅', '中元', '陰', 9])
    expect([c.xunShou, c.zhiFu, c.zhiFuPalace, c.zhiShi, c.zhiShiPalace]).toEqual(['甲辰', '天禽', 9, '死門', 1])
    expect(c.kong).toEqual(['寅', '卯'])
    expect([c.horse, c.horsePalace]).toEqual(['寅', 8])
    expect(grid(c)).toEqual({
      1: '己/乙 天任 死門 白虎',
      2: '庚/丙壬 天柱 傷門 九天',
      3: '癸/丁 天輔 開門 太陰',
      4: '戊/癸 天英 休門 螣蛇',
      5: '/壬',
      6: '乙/辛 天蓬 景門 玄武',
      7: '辛/庚 天心 杜門 九地',
      8: '丁/己 天沖 驚門 六合',
      9: '丙壬/戊 天芮 生門 值符',
    })
  })
})

describe('cast：邊界', () => {
  it('拆補法以交節時刻換節氣：2024 夏至 06-21 04:51（北京時間）', () => {
    expect(qimen.cast(ask('2024-06-20T20:50:00Z'), ctx).jieqi).toBe('芒種')
    expect(qimen.cast(ask('2024-06-20T20:52:00Z'), ctx).jieqi).toBe('夏至')
    // 同一瞬間換時區，節氣不變（節氣是瞬間，不是當地日期）
    expect(qimen.cast(ask('2024-06-20T20:52:00Z', 'America/New_York'), ctx).jieqi).toBe('夏至')
  })

  it('23 點換日：2024-06-21 23:30 台北為丁巳日庚子時', () => {
    const c = qimen.cast(ask('2024-06-21T15:30:00Z'), ctx)
    expect([c.dayGanzhi, c.hour]).toEqual(['丁巳', '庚子'])
    expect(c.local).toBe('2024-06-21 23:30')
  })

  it('同輸入兩次結果相同；無效時間丟錯', () => {
    expect(qimen.cast(ask('2025-01-01T04:00:00Z'), ctx)).toEqual(qimen.cast(ask('2025-01-01T04:00:00Z'), ctx))
    expect(() => qimen.cast(ask('nope'), ctx)).toThrow()
  })
})

function palace(p: Partial<QimenPalace> & Pick<QimenPalace, 'palace'>): QimenPalace {
  return { gua: '', earth: [], heaven: [], stars: [], door: null, god: null, ...p }
}

describe('palacePatterns', () => {
  it('門迫：門剋宮才算，宮剋門不算', () => {
    expect(palacePatterns(palace({ palace: 3, door: '開門' }))).toContain('門迫') // 金剋木
    expect(palacePatterns(palace({ palace: 1, door: '生門' }))).toContain('門迫') // 土剋水
    expect(palacePatterns(palace({ palace: 9, door: '開門' }))).not.toContain('門迫') // 火剋金：宮制門
  })

  it('擊刑、三奇入墓', () => {
    expect(palacePatterns(palace({ palace: 3, heaven: ['戊'] }))).toEqual(['擊刑'])
    expect(palacePatterns(palace({ palace: 4, heaven: ['壬'] }))).toEqual(['擊刑'])
    expect(palacePatterns(palace({ palace: 6, heaven: ['丙'] }))).toEqual(['入墓'])
    expect(palacePatterns(palace({ palace: 8, heaven: ['丁'] }))).toEqual(['入墓'])
  })

  it('十干克應與三遁（含寄干）', () => {
    expect(palacePatterns(palace({ palace: 7, heaven: ['戊'], earth: ['丙'] }))).toEqual(['青龍返首'])
    expect(palacePatterns(palace({ palace: 7, heaven: ['丙'], earth: ['戊'] }))).toEqual(['飛鳥跌穴'])
    expect(palacePatterns(palace({ palace: 2, heaven: ['庚'], earth: ['甲', '癸'] }))).toEqual(['大格'])
    expect(palacePatterns(palace({ palace: 1, heaven: ['丙'], earth: ['丁'], door: '生門' }))).toEqual(['門迫', '天遁'])
    expect(palacePatterns(palace({ palace: 7, heaven: ['丁'], earth: ['甲'], door: '休門', god: '太陰' }))).toEqual(['人遁'])
  })
})

describe('annotate', () => {
  const TOPICS: Topic[] = ['事業', '財運', '感情', '健康', '學業', '其他']

  it('事業看開門所在宮：2025-01-01 開門在離九（天蓬、九天、天盤辛→午自刑）', () => {
    const c = qimen.cast(ask('2025-01-01T04:00:00Z'), ctx)
    const ids = qimen.annotate(c, { topic: '事業', timeframe: '不限' }).map((f) => f.id)
    expect(ids).toEqual([
      'qimen.pattern.返吟',
      'qimen.star.天蓬.p9',
      'qimen.starclass.天蓬.p9',
      'qimen.door.開門.p9',
      'qimen.god.九天.p9',
      'qimen.pattern.擊刑.p9',
    ])
  })

  it('財運看生門與天盤戊；感情看六合與天盤乙、庚；健康看天芮', () => {
    const c = qimen.cast(ask('2024-03-01T02:00:00Z'), ctx)
    const palacesOf = (topic: Topic) =>
      [...new Set(qimen.annotate(c, { topic, timeframe: '不限' }).map((f) => f.id.split('.')[3]))].filter(Boolean)
    expect(palacesOf('財運')).toEqual(['p3', 'p1']) // 生門在三、天盤戊在一
    expect(palacesOf('感情')).toEqual(['p4', 'p2', 'p8']) // 六合在四、天盤乙在二、天盤庚在八
    expect(palacesOf('健康')).toEqual(['p8'])
    expect(palacesOf('學業')).toEqual(['p2', 'p6']) // 景門在二、天輔在六
    expect(palacesOf('其他')).toEqual(['p1', 'p2']) // 值符、值使
  })

  it('全部 18 局 × 60 時 × 6 類：Fact id 唯一、格式正確、都有原文與譯文', () => {
    let count = 0
    for (const dun of ['陽', '陰'] as const) {
      for (let ju = 1; ju <= 9; ju++) {
        for (let i = 0; i < 60; i++) {
          const hour = '甲乙丙丁戊己庚辛壬癸'[i % 10] + '子丑寅卯辰巳午未申酉戌亥'[i % 12]
          const chart = plateFromJu(dun, ju, hour) as QimenChart
          for (const topic of TOPICS) {
            const focus: Focus = { topic, timeframe: '不限' }
            const facts = qimen.annotate(chart, focus)
            expect(facts.length).toBeGreaterThan(0)
            expect(new Set(facts.map((f) => f.id)).size).toBe(facts.length)
            for (const f of facts) {
              if (!/^qimen\.(star|starclass|door|god|pattern)\.[^.]+(\.p[1-9])?$/.test(f.id)) throw new Error(f.id)
              if (!f.statement || !translateFact(f.id)) throw new Error(`缺原文或譯文：${f.id}`)
              expect(f.topics).toEqual([topic])
              count++
            }
          }
        }
      }
    }
    expect(count).toBeGreaterThan(0)
  })
})

describe('engine 宣告', () => {
  it('看事、qimen、school 寫明拆補法與轉盤', () => {
    expect(qimen.id).toBe('qimen')
    expect(qimen.kind).toBe('divination')
    expect(qimen.school.ju).toContain('拆補法')
    expect(qimen.school.method).toContain('轉盤')
  })
})

describe('天禽隨天芮', () => {
  // 轉盤中五寄坤：天芮宮同時有天芮、天禽兩星，兩星的原文都要能被引用。
  const chart = qimen.cast(ask('2024-03-01T02:00:00.000Z'), ctx)
  const ruiPalace = chart.palaces.find((p) => p.stars.includes('天禽'))!

  it('健康取天芮宮時，天禽的星義也進 facts', () => {
    const ids = qimen.annotate(chart, { topic: '健康', timeframe: '不限' }).map((f) => f.id)
    expect(ids).toContain(`qimen.star.天芮.p${ruiPalace.palace}`)
    expect(ids).toContain(`qimen.star.天禽.p${ruiPalace.palace}`)
  })
})
