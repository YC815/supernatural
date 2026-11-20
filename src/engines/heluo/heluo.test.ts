import { describe, expect, it } from 'vitest'
import type { BirthInput, CastContext, Focus } from '@/core/types'
import { heluo, reduceNumber, yuanTangPosition } from './index'
import { translateFact } from '@/data/heluo/translations'
import { wuJiTrigram, yuanOfYear } from '@/data/heluo'

/**
 * 對照來源：
 * [書例] 國學軟件「河洛理數之命理起盤（二）」兩個範例（https://www.guoxueruanjian.com/heluolishu/p/393.html）：
 *   1) 1928-07-29 22:04 男（戊辰 己未 庚午 丁亥）：天數 38→3、地數 28→8，先天雷山小過，
 *      亥為陰時、四陰二陽，元堂九四，後天山地剝。
 *   2) 1961-11-18 12:33 男（辛丑 己亥 乙卯 壬午）：天數 25→5（中元陰男寄坤）、地數 38→8，
 *      陰男天下地上，先天山地剝，午為陰時、五陰一陽，元堂初六，後天雷山小過。
 * [規則] 配數表、25/30 化簡、五寄：見 src/data/heluo/index.ts 檔頭。
 * 未對照線上河洛排盤程式。「本類爻僅一爻納兩支」特例取自元堂爻位式的轉述，書例未涵蓋，僅測試實作與該說法一致。
 */
const ctx: CastContext = {
  rng: () => {
    throw new Error('不得使用 rng')
  },
  now: new Date(0),
}
const focus: Focus = { topic: '其他', timeframe: '不限' }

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

describe('書例', () => {
  it('1928-07-29 22:04 男 → 先天小過、元堂九四、後天剝', () => {
    const c = heluo.cast(input('1928-07-29T22:04', 'male'), ctx)
    const r = c.reading!
    expect(c.pillars).toEqual({ year: '戊辰', month: '己未', day: '庚午', hour: '丁亥' })
    expect([r.heavenTotal, r.earthTotal]).toEqual([38, 28])
    expect([r.heavenDigit, r.earthDigit]).toEqual([3, 8])
    expect(r.heavenUpper).toBe(true)
    expect(r.xiantian.name).toBe('小過')
    expect(r.yuanTang).toEqual({ position: 4, branch: '亥' })
    expect(r.houtian.name).toBe('剝')
  })

  it('1961-11-18 12:33 男 → 先天剝、元堂初六、後天小過', () => {
    const c = heluo.cast(input('1961-11-18T12:33', 'male'), ctx)
    const r = c.reading!
    expect(c.pillars).toEqual({ year: '辛丑', month: '己亥', day: '乙卯', hour: '壬午' })
    expect([r.heavenTotal, r.earthTotal]).toEqual([25, 38])
    expect([r.heavenDigit, r.earthDigit]).toEqual([5, 8])
    expect(r.yuan).toBe('中元')
    expect(r.heavenTrigram).toBe('坤')
    expect(r.heavenUpper).toBe(false)
    expect(r.xiantian.name).toBe('剝')
    expect(r.yuanTang).toEqual({ position: 1, branch: '午' })
    expect(r.houtian.name).toBe('小過')
  })

  it('同八字改女命：陽男陰女規則翻轉上下卦', () => {
    const r = heluo.cast(input('1928-07-29T22:04', 'female'), ctx).reading!
    expect(r.heavenUpper).toBe(false)
    expect(r.xiantian.name).not.toBe('小過')
  })
})

describe('規則', () => {
  it('化簡', () => {
    expect(reduceNumber(38, 25)).toBe(3)
    expect(reduceNumber(25, 25)).toBe(5)
    expect(reduceNumber(38, 30)).toBe(8)
    expect(reduceNumber(28, 30)).toBe(8)
    expect(reduceNumber(20, 30)).toBe(5)
    expect(reduceNumber(17, 25)).toBe(7)
  })

  it('三元與五寄', () => {
    expect(yuanOfYear(1923)).toBe('上元')
    expect(yuanOfYear(1924)).toBe('中元')
    expect(yuanOfYear(1983)).toBe('中元')
    expect(yuanOfYear(1984)).toBe('下元')
    expect(yuanOfYear(2044)).toBe('上元')
    expect(wuJiTrigram('上元', 'male', true)).toBe('艮')
    expect(wuJiTrigram('上元', 'female', true)).toBe('坤')
    expect(wuJiTrigram('中元', 'male', false)).toBe('坤')
    expect(wuJiTrigram('下元', 'male', false)).toBe('離')
    expect(wuJiTrigram('下元', 'female', false)).toBe('兌')
  })

  it('元堂：陽時先陽爻、陰時先陰爻（四陰二陽 [0,0,1,1,0,0]）', () => {
    const l = [0, 0, 1, 1, 0, 0] as const
    expect(yuanTangPosition(l, '子')).toBe(3)
    expect(yuanTangPosition(l, '丑')).toBe(4)
    expect(yuanTangPosition(l, '寅')).toBe(1)
    expect(yuanTangPosition(l, '巳')).toBe(6)
    expect(yuanTangPosition(l, '午')).toBe(1)
    expect(yuanTangPosition(l, '酉')).toBe(6)
    expect(yuanTangPosition(l, '戌')).toBe(3)
    expect(yuanTangPosition(l, '亥')).toBe(4)
  })

  it('元堂：本類爻僅一爻納兩支', () => {
    const l = [0, 0, 0, 0, 0, 1] as const // 五陰一陽，陽時
    expect(yuanTangPosition(l, '子')).toBe(6)
    expect(yuanTangPosition(l, '丑')).toBe(6)
    expect(yuanTangPosition(l, '寅')).toBe(1)
  })
})

describe('時辰與輸出', () => {
  it('時辰不詳：不起卦、無斷語', () => {
    const c = heluo.cast(input('1928-07-29T12:00', 'male', false), ctx)
    expect(c.timeKnown).toBe(false)
    expect(c.reading).toBeNull()
    expect(c.pillars.hour).toBeNull()
    expect(heluo.annotate(c, focus)).toEqual([])
  })

  it('annotate：三條 Fact，id 可重現且內容為周易經文', () => {
    const c = heluo.cast(input('1928-07-29T22:04', 'male'), ctx)
    const facts = heluo.annotate(c, focus)
    expect(facts.map((f) => f.id)).toEqual([
      'heluo.xiantian.小過.judgment',
      'heluo.yuantang.小過.yao.4',
      'heluo.houtian.剝.judgment',
    ])
    expect(facts[1].statement).toContain('弗過遇之')
    expect(facts.every((f) => f.statement.length > 0)).toBe(true)
  })

  it('同輸入同輸出；translateFact 尚無譯文', () => {
    const a = heluo.cast(input('1990-05-06T10:15', 'female'), ctx)
    expect(heluo.cast(input('1990-05-06T10:15', 'female'), ctx)).toEqual(a)
    expect(translateFact()).toBeUndefined()
  })

  it('任意日期都能起出合法卦（500 個隨機日期、兩性別）', () => {
    for (let i = 0; i < 500; i++) {
      const d = new Date(Date.UTC(1900, 0, 1 + i * 83))
      const s = `${d.toISOString().slice(0, 10)}T${String((i * 7) % 24).padStart(2, '0')}:15`
      for (const g of ['male', 'female'] as const) {
        const r = heluo.cast(input(s, g), ctx).reading!
        expect(r.xiantian.number).toBeGreaterThanOrEqual(1)
        expect(r.houtian.number).toBeLessThanOrEqual(64)
        expect(r.yuanTang.position).toBeGreaterThanOrEqual(1)
        expect(r.yuanTang.position).toBeLessThanOrEqual(6)
      }
    }
  })
})
