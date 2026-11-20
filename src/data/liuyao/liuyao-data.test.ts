import { describe, expect, it } from 'vitest'
import { HEXAGRAMS } from '@/data/iching'
import { HUANGJINCE_META, HUANGJINCE_PARAGRAPHS, HUANGJINCE_RULES, NAJIA, PALACES, ruleText } from './index'

// 對照來源：
// - 《增刪卜易》篇首「八純卦納甲圖」https://zh.wikisource.org/wiki/增刪卜易 （revid 2572918）
// - 《黃金策》卜筮正宗本 https://zh.wikisource.org/wiki/黃金策 （revid 2452958）

describe('納甲表', () => {
  it('八純卦納甲圖：初爻至上爻', () => {
    const row = (t: keyof typeof NAJIA) =>
      [...NAJIA[t].inner.zhi.map((z) => NAJIA[t].inner.gan + z), ...NAJIA[t].outer.zhi.map((z) => NAJIA[t].outer.gan + z)].join('')
    expect(row('乾')).toBe('甲子甲寅甲辰壬午壬申壬戌')
    expect(row('震')).toBe('庚子庚寅庚辰庚午庚申庚戌')
    expect(row('坎')).toBe('戊寅戊辰戊午戊申戊戌戊子')
    expect(row('艮')).toBe('丙辰丙午丙申丙戌丙子丙寅')
    expect(row('坤')).toBe('乙未乙巳乙卯癸丑癸亥癸酉')
    expect(row('巽')).toBe('辛丑辛亥辛酉辛未辛巳辛卯')
    expect(row('離')).toBe('己卯己丑己亥己酉己未己巳')
    expect(row('兌')).toBe('丁巳丁卯丁丑丁亥丁酉丁未')
  })

  it('八宮表的卦名都在 iching 資料內', () => {
    const names = new Set(HEXAGRAMS.map((h) => h.name))
    for (const n of Object.values(PALACES).flat()) expect(names.has(n), n).toBe(true)
  })
})

describe('huangjince.json', () => {
  it('meta 欄位齊全', () => {
    for (const k of ['title', 'source', 'version', 'license', 'processing'] as const) {
      expect(HUANGJINCE_META[k].length).toBeGreaterThan(0)
    }
  })

  it('每條規則指向存在的段落；段落都被規則用到', () => {
    const used = new Set(Object.values(HUANGJINCE_RULES).map((r) => r.paragraph))
    expect([...used].sort()).toEqual(Object.keys(HUANGJINCE_PARAGRAPHS).sort())
    for (const [key, r] of Object.entries(HUANGJINCE_RULES)) {
      expect(HUANGJINCE_PARAGRAPHS[r.paragraph], key).toBeDefined()
      expect(r.paragraph.startsWith(`${HUANGJINCE_PARAGRAPHS[r.paragraph].section}.`)).toBe(true)
    }
  })

  it('原文抽查（逐字對照維基文庫本）', () => {
    expect(ruleText('yongshen.有氣').text).toBe('用神有氣無他故，所作皆成。主象徒存更被傷，凡謀不遂。')
    expect(ruleText('yongshen.回頭剋').text).toBe('戒回頭之剋我，勿反德以扶人。')
    expect(ruleText('topic.財運.財旺福興')).toMatchObject({
      section: '求財',
      text: '財旺福興，無問公私皆稱意；財空福絕，不拘營運總違心。',
      polarity: '吉',
    })
    expect(ruleText('topic.感情.六沖').text).toBe('六合則易而且吉，六沖則難而又凶。')
  })

  it('查無規則即拋錯', () => {
    expect(() => ruleText('不存在')).toThrow()
  })
})
