import { describe, expect, it } from 'vitest'
import { createRng } from '@/core/rng'
import type { BirthInput, CastContext, Topic } from '@/core/types'
import { ziwei } from '@/engines/ziwei'
import { ZIWEI_STARS } from './index'
import { ZIWEI_TRANSLATION_IDS, ZIWEI_TRANSLATION_META, translateFact } from './translations'

const ctx: CastContext = { rng: createRng('ziwei-translation-test'), now: new Date('2026-11-20T04:00:00Z') }

const TOPICS: Topic[] = ['感情', '事業', '財運', '健康', '學業', '其他']

function birth(trueSolar: string): BirthInput {
  return {
    instant: '2000-01-01T00:00:00Z',
    localCivil: trueSolar,
    trueSolar,
    timeKnown: true,
    latitude: 25.03,
    longitude: 121.56,
    timezone: 'Asia/Taipei',
    gender: 'female',
  }
}

const pad = (n: number) => String(n).padStart(2, '0')

describe('紫微斗數主星白話譯文', () => {
  it('key 與 14 主星一一對應', () => {
    const expected = ZIWEI_STARS.map((s) => `ziwei.star.${s.name}`)
    expect(expected).toHaveLength(14)
    expect([...ZIWEI_TRANSLATION_IDS].sort()).toEqual([...expected].sort())
  })

  it('各種生辰、各議題下 engine 實際產生的每個 Fact id（含借星）都有非空譯文，且 14 星都出現過', { timeout: 60_000 }, () => {
    const seen = new Set<string>()
    let borrowed = 0
    for (let year = 1980; year <= 1981; year++) {
      for (let month = 1; month <= 12; month++) {
        for (let hour = 0; hour < 24; hour += 3) {
          const chart = ziwei.cast(
            { ...birth(`${year}-${pad(month)}-${pad(10 + (hour % 15))}T${pad(hour)}:30`) },
            ctx,
          )
          for (const topic of TOPICS) {
            for (const f of ziwei.annotate(chart, { topic, timeframe: '今年' })) {
              const t = translateFact(f.id)
              if (!t || t.trim().length === 0 || /[\r\n]/.test(t)) throw new Error(`缺譯文或格式不對：${f.id}`)
              seen.add(f.id.split('.').pop()!)
              if (f.id.includes('.borrowed.')) borrowed++
            }
          }
        }
      }
    }
    expect(borrowed).toBeGreaterThan(0)
    expect([...seen].sort()).toEqual(ZIWEI_STARS.map((s) => s.name).sort())
  })

  it('不同宮位、本宮或借星共用同一星譯文', () => {
    expect(translateFact('ziwei.palace.命宮.star.紫微')).toBe(translateFact('ziwei.palace.財帛.borrowed.紫微'))
    expect(translateFact('ziwei.palace.命宮.star.紫微')).toBe(translateFact('ziwei.star.紫微'))
  })

  it('meta.translator 為 llm，並載明日期與授權', () => {
    expect(ZIWEI_TRANSLATION_META.translator).toBe('llm')
    expect(ZIWEI_TRANSLATION_META.date).toBe('2026-11-20')
    expect(ZIWEI_TRANSLATION_META.license.length).toBeGreaterThan(0)
  })

  it('查無的 id 回傳 undefined', () => {
    expect(translateFact('ziwei.palace.命宮.star.左輔')).toBeUndefined()
    expect(translateFact('ziwei.palace.命宮.other.紫微')).toBeUndefined()
    expect(translateFact('toString')).toBeUndefined()
  })
})
