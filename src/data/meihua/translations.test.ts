import { describe, expect, it } from 'vitest'
import type { Focus } from '@/core/types'
import { chartFromNumbers, meihua } from '@/engines/meihua'
import { TIYONG_RELATIONS } from './index'
import { MEIHUA_TRANSLATION_IDS, MEIHUA_TRANSLATION_META, translateFact } from './translations'

const focus: Focus = { topic: '事業', timeframe: '不限' }

describe('梅花易數體用白話譯文', () => {
  it('key 與 5 種體用關係一一對應', () => {
    const expected = Object.keys(TIYONG_RELATIONS).map((r) => `meihua.tiyong.${r}`)
    expect(MEIHUA_TRANSLATION_IDS).toHaveLength(5)
    expect([...MEIHUA_TRANSLATION_IDS].sort()).toEqual([...expected].sort())
  })

  it('遍歷全部起卦數字，engine 產生的每個 Fact id（體用與動爻）都有非空譯文', () => {
    const relations = new Set<string>()
    let count = 0
    for (let year = 1; year <= 12; year++) {
      for (let month = 1; month <= 12; month++) {
        for (let day = 1; day <= 30; day++) {
          for (let hour = 1; hour <= 12; hour++) {
            const chart = { ...chartFromNumbers({ year, month, day, hour }), lunar: '' }
            for (const f of meihua.annotate(chart, focus)) {
              const t = translateFact(f.id)
              if (!t || t.trim().length === 0 || /[\r\n]/.test(t)) {
                throw new Error(`缺譯文或格式不對：${f.id}`)
              }
              if (f.id.startsWith('meihua.tiyong.')) relations.add(f.id.split('.')[3])
              count++
            }
          }
        }
      }
    }
    expect(count).toBeGreaterThan(0)
    expect([...relations].sort()).toEqual(Object.keys(TIYONG_RELATIONS).sort())
  })

  it('scope 不影響體用譯文；爻辭沿用 iching 譯文', () => {
    expect(translateFact('meihua.tiyong.primary.比和')).toBe(translateFact('meihua.tiyong.changed.比和'))
    expect(translateFact('meihua.hex.乾.yao.3')).toBe('君子整天勤奮不懈，到了傍晚仍戒慎警惕；處境危厲，沒有咎害。')
  })

  it('meta.translator 為 llm，並載明日期與授權', () => {
    expect(MEIHUA_TRANSLATION_META.translator).toBe('llm')
    expect(MEIHUA_TRANSLATION_META.date).toBe('2026-11-20')
    expect(MEIHUA_TRANSLATION_META.license.length).toBeGreaterThan(0)
  })

  it('查無的 id 回傳 undefined', () => {
    expect(translateFact('meihua.tiyong.primary.不存在')).toBeUndefined()
    expect(translateFact('meihua.hex.不存在.yao.1')).toBeUndefined()
    expect(translateFact('toString')).toBeUndefined()
  })
})
