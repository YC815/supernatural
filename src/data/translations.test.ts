import { describe, expect, it } from 'vitest'
import { translateFact } from './translations'

describe('translateFact 總入口', () => {
  it.each([
    'iching.hex.乾.judgment',
    'tarot.pos.covers.card.major-00-fool.upright',
    'qian.lot.1.poem',
    'meihua.tiyong.primary.比和',
    'bazi.daymaster.甲',
    'ziwei.star.紫微',
    'natal.house.1',
    'horary.house.7',
    'numerology.lifepath.1',
  ])('%s 查得到譯文', (id) => {
    expect(translateFact(id)).toBeTruthy()
  })

  it('未知 engine 回 undefined', () => {
    expect(translateFact('nope.x')).toBeUndefined()
    expect(translateFact('noprefix')).toBeUndefined()
  })
})
