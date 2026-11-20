import { describe, expect, it } from 'vitest'
import { kangxiStrokes } from '@/data/name'
import {
  KANGXI_RADICALS,
  MICHA_META,
  SPLIT_COUNT,
  SPLIT_META,
  UNIHAN_META,
  forms,
  kangxiOf,
  michaLookup,
  radicalOf,
  splitOf,
  unihanStrokes,
} from './index'

describe('測字資料 meta', () => {
  it('Unihan、測字秘牒、拆字表都註明出處與授權', () => {
    expect(UNIHAN_META.source).toContain('unicode.org')
    expect(UNIHAN_META.license).toContain('Unicode')
    expect(MICHA_META.source).toContain('wikisource')
    expect(MICHA_META.license).toContain('公有領域')
    expect(SPLIT_META.source).toContain('LLM')
  })
})

describe('Unihan 部首與筆畫', () => {
  // 對照 Unihan kRSUnicode / kTotalStrokes：江 85.3 6、問 30.8 11、思 61.5 9、龍 212.0 16
  it('部首與總筆畫', () => {
    expect(radicalOf('江')).toEqual({ num: 85, char: '水' })
    expect(radicalOf('問')?.num).toBe(30)
    expect(radicalOf('思')?.num).toBe(61)
    expect(radicalOf('龍')).toEqual({ num: 212, char: '龍' })
    expect(unihanStrokes('江')).toBe(6)
    expect(unihanStrokes('問')).toBe(11)
    expect(unihanStrokes('思')).toBe(9)
    expect(unihanStrokes('龍')).toBe(16)
  })
  it('部首表 214 項且互不重複', () => {
    expect(new Set(KANGXI_RADICALS).size).toBe(214)
  })
  it('覆蓋率：康熙筆畫表裡的常用字，Unihan 部首幾乎都查得到', () => {
    const sample = Array.from('的一是不了人我在有他這中大來上國個到說們為子和你地出道也時年得就那要下以生會自著去之過家學對可她裡後小麼心多天而能好都然沒日於起還發成事只作當想看文無開手十用主行方又如前所本見經頭面公同三已老從動兩長知民樣現分將外但身些與高意進把法此實回二理美點月明其種聲全工己話兒者向情部正名際機最')
    const missing = sample.filter((c) => radicalOf(c) === undefined)
    expect(missing).toEqual([])
  })
  it('康熙筆畫與 Unihan 總筆畫差距小（抽查常用字，同筆畫率 ≥ 80%）', () => {
    const sample = Array.from('的一是不了人我在有他這中大來上個到們為子和你地出道也時得就那要下以生會自著去之過家學對可她後小心多天而能好都然沒日起事作當想看文無手用主行方又如前所本見動兩長知民樣現分外但身些與高意進把法此實回二理美點月明其種工己話者向情名機最')
    const same = sample.filter((c) => unihanStrokes(c) === kangxiOf(c)?.count)
    expect(same.length / sample.length).toBeGreaterThanOrEqual(0.8)
  })
  it('簡繁變體雙向', () => {
    expect(forms('问')).toContain('問')
    expect(forms('問')).toContain('问')
    expect(forms('江')).toEqual(['江'])
  })
})

describe('拆字表', () => {
  it('表內約三百字，每筆至少 2 個部件、各為單一字元', () => {
    expect(SPLIT_COUNT).toBeGreaterThan(250)
    for (const ch of '問思忘忍江鐘謝騎') {
      const s = splitOf(ch)
      expect(s?.parts.length).toBeGreaterThanOrEqual(2)
      for (const p of s?.parts ?? []) expect(Array.from(p)).toHaveLength(1)
    }
  })
  it('部件康熙筆畫加總與原字吻合者 ≥ 80%（其餘為偏旁字形、連筆等合理差異）', () => {
    const chars = Array.from(
      '問閒間悶閃聞思想相忘忍志念怒患惡意江河海湖清洋池法活治注港沒決汗波洗測則財貧貨貸賺明朋林森好妹姻婚姐如始妙安字家守室客病疾痛試說話語認論訪計許謀誠談請訴詩謝紅結給終約細線時晴早星昨晚暗昌和秋科秀利松校根村板桃李杜棋功助動努加勉男信他作住位件休仙佳係仁付何伴但打找提持招抱指接授捕技花草英苦若菜荷道運近通進遇逃迷速連造全錢銀錯針左右吉古告名吃呆味唱吹吳只句台君否吐因困固囚峰崇崩炎灰煙燈災燃炒炮煩砂破碑碗地城場堂基天夫太未末本界福神祝祖社祥禍祿孝教敗改放故收效騎鮮鴨狗猜狂猛獨狼陽院降阿除限郎理現球玩靜雪雲霜零雷需軍輸輕飯飲飽餓館等筆笑筒簡管精粉起越超跑路跟跳距主音章童多外孩孫',
    )
    let ok = 0
    let comparable = 0
    for (const ch of chars) {
      const s = splitOf(ch)
      const total = kangxiStrokes(ch)
      if (!s || total === undefined) continue
      const parts = s.parts.map((p) => kangxiStrokes(p) ?? 0)
      if (parts.includes(0)) continue
      comparable++
      if (parts.reduce((a, b) => a + b, 0) === total) ok++
    }
    expect(comparable).toBeGreaterThan(100)
    expect(ok / comparable).toBeGreaterThanOrEqual(0.8)
  })
})

describe('測字秘牒', () => {
  it('卷三、卷四、卷五都有條文', () => {
    expect(michaLookup('ge', '江')?.texts).toEqual(['功名源远财源半空'])
    expect(michaLookup('shuangju', '见')?.texts[0]).toContain('有容乃得宽舒')
    expect(michaLookup('san', '心')?.texts).toEqual(['未必 愁根忧中 虑尽'])
  })
  it('沒收的字回 undefined', () => {
    expect(michaLookup('ge', '龘')).toBeUndefined()
  })
})
