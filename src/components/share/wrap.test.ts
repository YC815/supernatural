import { describe, expect, it } from 'vitest'
import { tokenize, wrap, wrapBalanced } from './wrap'

/** 每個字元寬 1（英數字一樣），方便算。 */
const measure = (s: string) => Array.from(s).length

describe('tokenize', () => {
  it('英數字整段一組，中文逐字', () => {
    expect(tokenize('我28歲想換iOS工作')).toEqual(['我', '28', '歲', '想', '換', 'iOS', '工', '作'])
  })
})

describe('wrap', () => {
  it('中文依寬度逐字斷行', () => {
    expect(wrap('一二三四五六七', 3, measure)).toEqual(['一二三', '四五六', '七'])
  })
  it('英數字不拆開', () => {
    expect(wrap('我想去Google', 4, measure)).toEqual(['我想去', 'Google'])
  })
  it('標點不放行首：連同前一個字一起換行', () => {
    expect(wrap('一二三，四五', 3, measure)).toEqual(['一二', '三，四', '五'])
  })
})

describe('wrapBalanced', () => {
  it('最後一行只剩一個字時，縮窄讓各行平均且不增加行數', () => {
    expect(wrapBalanced('一二三四五六七八九十甲', 10, measure)).toEqual(['一二三四五六七八', '九十甲'])
  })
  it('一行就塞得下時原樣回傳', () => {
    expect(wrapBalanced('一二三', 10, measure)).toEqual(['一二三'])
  })
})
