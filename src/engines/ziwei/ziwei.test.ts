import { describe, expect, it } from 'vitest'
import { createRng } from '@/core/rng'
import type { BirthInput, CastContext, Topic } from '@/core/types'
import { ZIWEI_STARS, starText } from '@/data/ziwei'
import { TOPIC_PALACE, ZiweiUnavailableError, toIztroTime, ziwei } from './index'

/**
 * 測試對照來源說明：
 * 本環境無法操作文墨天機等互動式排盤網頁，下列命宮、五行局、命宮主星「僅以 iztro 2.6.5 輸出為準，未對照外部排盤」。
 * 能獨立驗證的只有：時辰索引換算（地支時辰表：子 23–1、丑 1–3 …）、
 * 晚子時進日（iztro 預設 dayDivide:forward，與「同日隔天早子時」等價）、宮位選取與借星規則（本專案寫死）。
 */

const ctx: CastContext = { rng: createRng('ziwei-test'), now: new Date('2026-11-20T04:00:00Z') }

function birth(trueSolar: string, over: Partial<BirthInput> = {}): BirthInput {
  return {
    instant: '2000-01-01T00:00:00Z',
    localCivil: trueSolar,
    trueSolar,
    timeKnown: true,
    latitude: 25.03,
    longitude: 121.56,
    timezone: 'Asia/Taipei',
    gender: 'female',
    ...over,
  }
}

const ALL_TOPICS: Topic[] = ['感情', '事業', '財運', '健康', '學業', '其他']
const focus = (topic: Topic) => ({ topic, timeframe: '今年' as const })

describe('時辰索引', () => {
  it.each([
    ['2000-08-16T00:30', 0],
    ['2000-08-16T01:00', 1],
    ['2000-08-16T02:59', 1],
    ['2000-08-16T03:00', 2],
    ['2000-08-16T04:00', 2],
    ['2000-08-16T12:00', 6],
    ['2000-08-16T21:30', 11],
    ['2000-08-16T22:59', 11],
    ['2000-08-16T23:00', 12],
    ['2000-08-16T23:59', 12],
  ])('%s → %i', (t, idx) => {
    expect(toIztroTime(t).timeIndex).toBe(idx)
  })
})

describe('cast', () => {
  it('時辰不詳丟 ZiweiUnavailableError', () => {
    expect(() => ziwei.cast(birth('2000-08-16T04:00', { timeKnown: false }), ctx)).toThrow(
      ZiweiUnavailableError,
    )
  })

  it('metadata', () => {
    expect(ziwei.id).toBe('ziwei')
    expect(ziwei.kind).toBe('natal')
    expect(ziwei.version).toBe('1.0.0')
    expect(ziwei.school.library).toBe('iztro')
    expect(ziwei.school.solarTime).toBe('真太陽時')
    expect(ziwei.school.emptyPalace).toBe('借對宮主星')
    expect(ziwei.school.text).toBe('《紫微斗數全書》')
  })

  // 僅以 iztro 輸出為準，未對照外部排盤。
  it('2000-08-16 04:00 女：命宮午、木三局、命宮紫微', () => {
    const c = ziwei.cast(birth('2000-08-16T04:00'), ctx)
    expect(c.soulBranch).toBe('午')
    expect(c.fiveElementsClass).toBe('木三局')
    expect(c.palaces.find((p) => p.name === '命宮')!.majorStars.map((s) => s.name)).toEqual(['紫微'])
  })

  // 僅以 iztro 輸出為準，未對照外部排盤。
  it('1985-03-09 17:10 女：命宮巳、金四局、命宮太陽', () => {
    const c = ziwei.cast(birth('1985-03-09T17:10'), ctx)
    expect(c.soulBranch).toBe('巳')
    expect(c.fiveElementsClass).toBe('金四局')
    expect(c.palaces.find((p) => p.name === '命宮')!.majorStars.map((s) => s.name)).toEqual(['太陽'])
  })

  // 僅以 iztro 輸出為準，未對照外部排盤。
  it('1976-11-02 09:00 男：命宮巳、水二局、命宮天機', () => {
    const c = ziwei.cast(birth('1976-11-02T09:00', { gender: 'male' }), ctx)
    expect(c.soulBranch).toBe('巳')
    expect(c.fiveElementsClass).toBe('水二局')
    expect(c.palaces.find((p) => p.name === '命宮')!.majorStars.map((s) => s.name)).toEqual(['天機'])
  })

  it('晚子時算次日：1990-05-17 23:30 與 1990-05-18 00:30 同盤', () => {
    const late = ziwei.cast(birth('1990-05-17T23:30', { gender: 'male' }), ctx)
    const early = ziwei.cast(birth('1990-05-18T00:30', { gender: 'male' }), ctx)
    expect(late.timeIndex).toBe(12)
    expect(early.timeIndex).toBe(0)
    expect(late.lunarDate).toBe(early.lunarDate)
    expect(late.palaces).toEqual(early.palaces)
    expect(late.soulBranch).toBe(early.soulBranch)
  })

  it('十二宮結構完整、可 JSON 序列化、恰一個身宮', () => {
    const c = ziwei.cast(birth('2000-08-16T04:00'), ctx)
    expect(c.palaces).toHaveLength(12)
    expect(new Set(c.palaces.map((p) => p.name)).size).toBe(12)
    expect(c.palaces.filter((p) => p.isBody)).toHaveLength(1)
    expect(c.palaces.find((p) => p.isBody)!.branch).toBe(c.bodyBranch)
    expect(JSON.parse(JSON.stringify(c))).toEqual(c)
    // 本命四化共四顆
    const mutagens = c.palaces.flatMap((p) => [...p.majorStars, ...p.minorStars]).filter((s) => s.mutagen)
    expect(mutagens).toHaveLength(4)
  })

  it('大限：ctx.now 當年所在大限涵蓋當時虛歲；流年命宮取流年地支所在宮', () => {
    const c = ziwei.cast(birth('2000-08-16T04:00'), ctx)
    expect(c.asOf).toBe('2026-11-20')
    expect(c.currentDecadal).not.toBeNull()
    const d = c.currentDecadal!
    expect(d.from).toBeLessThanOrEqual(c.yearly.nominalAge)
    expect(c.yearly.nominalAge).toBeLessThanOrEqual(d.to)
    // 2026 為丙午年（干支曆算法：地支午）
    expect(c.yearly.branch).toBe('午')
    expect(c.palaces.find((p) => p.name === c.yearly.soulPalace)!.branch).toBe('午')
  })

  it('相同輸入、不同 rng 結果相同（不用亂數）', () => {
    const a = ziwei.cast(birth('2000-08-16T04:00'), { ...ctx, rng: createRng('a') })
    const b = ziwei.cast(birth('2000-08-16T04:00'), { ...ctx, rng: createRng('b') })
    expect(a).toEqual(b)
  })
})

describe('annotate 宮位選取', () => {
  const chart = ziwei.cast(birth('2000-08-16T04:00'), ctx)

  it.each(ALL_TOPICS)('%s：命宮＋對應宮', (topic) => {
    const facts = ziwei.annotate(chart, focus(topic))
    const palaces = new Set(facts.map((f) => f.id.split('.')[2]))
    const expected = new Set(['命宮', TOPIC_PALACE[topic]])
    for (const p of palaces) expect(expected.has(p)).toBe(true)
    expect(palaces.has('命宮')).toBe(true) // 此盤命宮有紫微
    expect(facts.every((f) => f.topics.length === 1 && f.topics[0] === topic)).toBe(true)
    expect(facts.every((f) => f.polarity === null)).toBe(true)
  })

  it('類別對應表', () => {
    expect(TOPIC_PALACE).toEqual({
      感情: '夫妻',
      事業: '官祿',
      財運: '財帛',
      健康: '疾厄',
      學業: '官祿',
      其他: '命宮',
    })
  })

  it('「其他」兩宮相同只取一次', () => {
    const facts = ziwei.annotate(chart, focus('其他'))
    const ids = facts.map((f) => f.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(facts.every((f) => f.id.startsWith('ziwei.palace.命宮.'))).toBe(true)
  })

  it('statement 等於資料原文，source 為篇名＋星名，id 唯一', () => {
    for (const topic of ALL_TOPICS) {
      const facts = ziwei.annotate(chart, focus(topic))
      expect(new Set(facts.map((f) => f.id)).size).toBe(facts.length)
      for (const f of facts) {
        const star = f.id.split('.').at(-1)!
        expect(f.statement).toBe(starText(star)!.text)
        expect(f.source).toBe(`紫微斗數全書·諸星問答論·${star}`)
      }
    }
  })

  it('每顆主星一筆：id 格式 ziwei.palace.<宮名>.star.<星名>', () => {
    const facts = ziwei.annotate(chart, focus('事業'))
    const life = chart.palaces.find((p) => p.name === '命宮')!.majorStars
    for (const s of life) {
      expect(facts.map((f) => f.id)).toContain(`ziwei.palace.命宮.star.${s.name}`)
    }
  })
})

describe('annotate 空宮借星', () => {
  // 1990-05-17 23:30 男：命宮在巳、無主星（僅以 iztro 輸出為準）；對宮遷移（亥）有廉貞、貪狼。
  const chart = ziwei.cast(birth('1990-05-17T23:30', { gender: 'male' }), ctx)

  it('命宮空宮，借對宮（遷移）主星', () => {
    expect(chart.palaces.find((p) => p.name === '命宮')!.majorStars).toHaveLength(0)
    const facts = ziwei.annotate(chart, focus('其他'))
    expect(facts.map((f) => f.id)).toEqual([
      'ziwei.palace.命宮.borrowed.廉貞',
      'ziwei.palace.命宮.borrowed.貪狼',
    ])
    expect(facts[0].statement).toBe(starText('廉貞')!.text)
  })

  it('命宮借星＋有主星的對應宮並存，id 唯一', () => {
    const facts = ziwei.annotate(chart, focus('財運'))
    const ids = facts.map((f) => f.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.some((i) => i.startsWith('ziwei.palace.命宮.borrowed.'))).toBe(true)
    expect(ids.some((i) => i.startsWith('ziwei.palace.財帛.star.'))).toBe(true)
  })
})

describe('資料', () => {
  it('十四主星都查得到資料', () => {
    const names = ['紫微', '天機', '太陽', '武曲', '天同', '廉貞', '天府', '太陰', '貪狼', '巨門', '天相', '天梁', '七殺', '破軍']
    expect(ZIWEI_STARS).toHaveLength(14)
    for (const n of names) expect(starText(n)?.text.length).toBeGreaterThan(30)
  })

  it('iztro 主星名（zh-TW）全部在資料中', () => {
    for (const d of ['2000-08-16T04:00', '1985-03-09T17:10', '1976-11-02T09:00', '1990-05-17T23:30']) {
      const c = ziwei.cast(birth(d), ctx)
      for (const p of c.palaces) for (const s of p.majorStars) expect(starText(s.name), s.name).toBeDefined()
    }
  })
})
