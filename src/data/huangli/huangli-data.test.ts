import { describe, expect, it } from 'vitest'
import { HUANGLI_META, HUANGLI_TERMS, HUANGLI_XIU, termTrad, xiuInfo, zhixingTrad } from './index'

describe('黃曆資料', () => {
  it('meta 齊全', () => {
    for (const k of ['title', 'source', 'version', 'license', 'processing'] as const) {
      expect(HUANGLI_META[k].length).toBeGreaterThan(0)
    }
  })

  it('二十八宿齊全，各有七曜、吉凶與星宿歌', () => {
    expect(Object.keys(HUANGLI_XIU)).toHaveLength(28)
    for (const name of '角亢氐房心尾箕斗牛女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫') {
      const x = xiuInfo(name)
      expect(x.song.length, name).toBeGreaterThan(20)
      expect('吉凶').toContain(x.luck)
      expect('日月火水木金土').toContain(x.zheng)
    }
    expect(() => xiuInfo('無')).toThrow()
  })

  it('簡繁轉換', () => {
    expect(termTrad('开市')).toBe('開市')
    expect(termTrad('祭祀')).toBe('祭祀')
    expect(zhixingTrad('满')).toBe('滿')
    expect(Object.keys(HUANGLI_TERMS).length).toBeGreaterThan(100)
  })
})
