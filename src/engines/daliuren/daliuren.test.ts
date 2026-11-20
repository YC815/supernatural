import { describe, expect, it } from 'vitest'
import type { CastContext, Focus, QuestionInput, Topic } from '@/core/types'
import { textForFactId } from '@/data/daliuren'
import { translateFact } from '@/data/daliuren/translations'
import { daliuren, hourZhi, yueJiangAt } from './index'

/**
 * 端到端（askedAt → 盤）對照：
 * - 課例出自《六壬大全》卷七「課經集一」（https://zh.wikisource.org/wiki/六壬大全/7 ，revision 854575），
 *   四課與天將逐課的對照見 chart.test.ts；這裡只確認時間換算後落到同一課。
 * - 日干支：以 2000-01-01 為戊午日（萬年曆通行錨點）推算，與 lunar-javascript 互相驗證（見下方「日干支」測試）。
 * - 2024 春分：2024-03-20 03:06 UTC（美國海軍天文台 USNO Earth's Seasons 表）。
 */

const ctx: CastContext = {
  rng: () => {
    throw new Error('大六壬不得使用 ctx.rng')
  },
  now: new Date(0),
}

function ask(askedAt: string, timezone = 'Asia/Taipei', topic: Topic = '事業'): QuestionInput {
  return { text: '測試', topic, timeframe: '不限', askedAt, latitude: 25, longitude: 121.5, timezone }
}

const cast = (askedAt: string, timezone?: string) => daliuren.cast(ask(askedAt, timezone), ctx)
const sanchuan = (askedAt: string, timezone?: string) => cast(askedAt, timezone).chuan.map((c) => c.zhi).join('')

/** 2000-01-01 戊午 起算的日干支（與 lunar-javascript 無關的獨立算法） */
function anchorGanZhi(y: number, m: number, d: number): string {
  const days = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(2000, 0, 1)) / 86_400_000)
  const n = (((54 + days) % 60) + 60) % 60 // 戊午為六十甲子第 55 個（index 54）
  return '甲乙丙丁戊己庚辛壬癸'[n % 10] + '子丑寅卯辰巳午未申酉戌亥'[n % 12]
}

describe('時間換算', () => {
  it('日干支與錨點推算一致', () => {
    expect(cast('2027-02-13T22:30:00Z').dayGanZhi).toBe(anchorGanZhi(2027, 2, 14))
    expect(cast('2024-03-03T17:30:00Z').dayGanZhi).toBe(anchorGanZhi(2024, 3, 4))
    expect(anchorGanZhi(2027, 2, 14)).toBe('甲子')
  })

  it('23 點換日、起子時', () => {
    const before = cast('2024-01-10T14:30:00Z') // 台北 22:30
    const after = cast('2024-01-10T15:30:00Z') // 台北 23:30
    expect([before.dayGanZhi, before.hourZhi]).toEqual([anchorGanZhi(2024, 1, 10), '亥'])
    expect([after.dayGanZhi, after.hourZhi]).toEqual([anchorGanZhi(2024, 1, 11), '子'])
    expect([0, 1, 2, 11, 12, 22, 23].map(hourZhi).join('')).toBe('子丑丑午午亥子')
  })

  it('依 timezone 取當地時間：同一瞬間在紐約是前一天巳時', () => {
    const ny = cast('2024-01-10T15:30:00Z', 'America/New_York')
    expect(ny.localTime).toBe('2024-01-10 10:30')
    expect([ny.dayGanZhi, ny.hourZhi]).toEqual([anchorGanZhi(2024, 1, 10), '巳'])
  })

  it('月將逢中氣換將：2024 春分 03:06 UTC 前為亥將、後為戌將', () => {
    expect(yueJiangAt(new Date('2024-03-20T03:00:00Z'))).toEqual({ zhongqi: '雨水', yueJiang: '亥' })
    expect(yueJiangAt(new Date('2024-03-20T03:10:00Z'))).toEqual({ zhongqi: '春分', yueJiang: '戌' })
    // 月將與占問地時區無關
    expect(cast('2024-03-20T03:10:00Z', 'America/Los_Angeles').yueJiang).toBe('戌')
  })

  it('無效 askedAt 直接報錯', () => {
    expect(() => cast('not-a-date')).toThrow()
  })
})

describe('askedAt 起課，對照《六壬大全》卷七課例', () => {
  it('賊剋（元首）：甲子日卯時子將 → 午卯子', () => {
    const c = cast('2027-02-13T22:30:00Z') // 台北 2027-02-14 06:30，大寒後子將
    expect([c.dayGanZhi, c.hourZhi, c.yueJiang]).toEqual(['甲子', '卯', '子'])
    expect(c.ke.map((k) => `${k.upper}${k.lower}`).join(' ')).toBe('亥甲 申亥 酉子 午酉')
    expect(c.chuan.map((x) => [x.zhi, x.general])).toEqual([['午', '青龍'], ['卯', '朱雀'], ['子', '天后']])
    expect(c.keTi).toBe('元首')
  })

  it('涉害：丁卯日丑時亥將 → 亥酉未', () => {
    const c = cast('2024-03-03T17:30:00Z')
    expect([c.dayGanZhi, c.hourZhi, c.yueJiang]).toEqual(['丁卯', '丑', '亥'])
    expect(sanchuan('2024-03-03T17:30:00Z')).toBe('亥酉未')
    expect(c.method).toBe('涉害')
  })

  it('涉害（見機）：甲午日辰時午將 → 辰午申', () => {
    const c = cast('2024-07-29T00:00:00Z')
    expect([c.dayGanZhi, c.hourZhi, c.yueJiang]).toEqual(['甲午', '辰', '午'])
    expect(c.chuan.map((x) => x.zhi).join('')).toBe('辰午申')
    expect(c.keTi).toBe('見機')
  })

  it('返吟：庚戌日寅時申將 → 寅申寅', () => {
    const c = cast('2024-06-14T20:00:00Z')
    expect([c.dayGanZhi, c.hourZhi, c.yueJiang]).toEqual(['庚戌', '寅', '申'])
    expect(c.chuan.map((x) => x.zhi).join('')).toBe('寅申寅')
    expect(c.method).toBe('返吟')
  })

  it('伏吟：癸丑日午時午將 → 丑戌未', () => {
    const c = cast('2024-08-17T04:00:00Z')
    expect([c.dayGanZhi, c.hourZhi, c.yueJiang]).toEqual(['癸丑', '午', '午'])
    expect(c.chuan.map((x) => x.zhi).join('')).toBe('丑戌未')
    expect([c.method, c.keTi]).toEqual(['伏吟', '自信'])
  })
})

describe('annotate', () => {
  const askedAts = [
    '2027-02-13T22:30:00Z', '2024-03-03T17:30:00Z', '2024-06-14T20:00:00Z',
    '2024-08-17T04:00:00Z', '2024-07-29T00:00:00Z', '2024-03-20T03:00:00Z',
  ]
  const topics: Topic[] = ['感情', '事業', '財運', '健康', '學業', '其他']

  it('Fact id 唯一、格式正確，原文與 id 對得上且有譯文', () => {
    for (const askedAt of askedAts) {
      for (const topic of topics) {
        const focus: Focus = { topic, timeframe: '不限' }
        const facts = daliuren.annotate(cast(askedAt), focus)
        const ids = facts.map((f) => f.id)
        expect(new Set(ids).size).toBe(ids.length)
        for (const f of facts) {
          expect(f.id).toMatch(/^daliuren\.(ke|ge|seq|jiang|leishen)\./)
          expect(textForFactId(f.id)).toBe(f.statement)
          expect(translateFact(f.id)).toBeTruthy()
          expect(f.topics).toEqual([topic])
        }
      }
    }
  })

  it('甲子日元首課：課體、課格、三傳次序、初傳天將、類神', () => {
    const ids = daliuren.annotate(cast('2027-02-13T22:30:00Z'), { topic: '感情', timeframe: '不限' }).map((f) => f.id)
    expect(ids).toEqual([
      'daliuren.ke.元首.0',
      'daliuren.ge.三交',
      'daliuren.ge.高蓋乘軒', // 《六壬指南》注：午卯子三傳曰高蓋乘軒
      'daliuren.seq.貴順',
      'daliuren.jiang.青龍',
      'daliuren.jiang.青龍.酉',
      'daliuren.leishen.感情.六合.未',
    ])
  })

  it('返吟有剋另加返吟總斷', () => {
    const ids = daliuren.annotate(cast('2024-06-14T20:00:00Z'), { topic: '事業', timeframe: '不限' }).map((f) => f.id)
    expect(ids).toContain('daliuren.ke.返吟')
    expect(ids).toContain('daliuren.ge.玄胎')
  })

  it('同一輸入結果可重現', () => {
    expect(cast('2024-03-03T17:30:00Z')).toEqual(cast('2024-03-03T17:30:00Z'))
  })
})
