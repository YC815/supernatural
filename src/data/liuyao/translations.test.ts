import { describe, expect, it } from 'vitest'
import type { LiuyaoCalendar } from '@/engines/liuyao'
import { chartFromValues, liuyao, xunkongOf } from '@/engines/liuyao'
import type { Topic } from '@/core/types'
import type { LineValue } from '@/engines/liuyao'
import type { Gan, Zhi } from './index'
import { HUANGJINCE_PARAGRAPHS } from './index'
import { LIUYAO_TRANSLATION_IDS, LIUYAO_TRANSLATION_META, translateFact } from './translations'

const cal = (m: Zhi, g: Gan, d: Zhi): LiuyaoCalendar => ({
  local: '', monthGan: '甲', monthZhi: m, dayGan: g, dayZhi: d, xunkong: xunkongOf(g, d),
})

describe('六爻白話譯文', () => {
  it('key 與 huangjince.json 段落一一對應', () => {
    const expected = Object.keys(HUANGJINCE_PARAGRAPHS).map((p) => `liuyao.para.${p}`)
    expect([...LIUYAO_TRANSLATION_IDS].sort()).toEqual(expected.sort())
  })

  it('遍歷全部 4096 種爻值 × 數組日月 × 各主題，engine 產生的每個 Fact id 都有非空譯文', () => {
    const topics: Topic[] = ['感情', '事業', '財運', '健康', '學業', '其他']
    const cals = [cal('亥', '己', '丑'), cal('午', '癸', '卯'), cal('辰', '戊', '子'), cal('酉', '丙', '辰')]
    const seen = new Set<string>()
    for (let n = 0; n < 4096; n++) {
      const values = [0, 1, 2, 3, 4, 5].map((i) => (6 + ((n >> (i * 2)) & 3)) as LineValue)
      for (const calendar of cals) {
        const chart = chartFromValues(values, calendar)
        for (const topic of topics) {
          for (const f of liuyao.annotate(chart, { topic, timeframe: '不限' })) {
            if (seen.has(f.id)) continue
            seen.add(f.id)
            const t = translateFact(f.id)
            if (!t || t.trim().length === 0) throw new Error(`缺譯文：${f.id}`)
          }
        }
      }
    }
    expect(seen.size).toBeGreaterThan(100)
  })

  it('卦辭沿用 iching 譯文；本義對到六親規則', () => {
    expect(translateFact('liuyao.hex.乾.judgment')).toBeDefined()
    expect(translateFact('liuyao.yongshen.妻財.本義')).toBe(translateFact('liuyao.yongshen.子孫.本義'))
    expect(translateFact('liuyao.yongshen.世爻.有氣')).toBe(translateFact('liuyao.yongshen.官鬼.受傷'))
  })

  it('meta.translator 為 llm', () => {
    expect(LIUYAO_TRANSLATION_META.translator).toBe('llm')
    expect(LIUYAO_TRANSLATION_META.license.length).toBeGreaterThan(0)
  })

  it('查無的 id 回傳 undefined', () => {
    expect(translateFact('liuyao.yongshen.世爻.不存在')).toBeUndefined()
    expect(translateFact('liuyao.topic.其他.x')).toBeUndefined()
    expect(translateFact('meihua.tiyong.比和')).toBeUndefined()
    expect(translateFact('liuyao.toString')).toBeUndefined()
  })
})
