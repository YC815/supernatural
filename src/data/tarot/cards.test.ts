import { describe, expect, it } from 'vitest'
import { CELTIC_CROSS_POSITIONS, TAROT_CARDS, TAROT_META, cardById } from './index'

/** 忽略大小寫、標點與空白，方便跨來源比對。 */
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '')

describe('塔羅原典資料', () => {
  it('共 78 張：22 大牌 + 4 花色 × 14', () => {
    expect(TAROT_CARDS).toHaveLength(78)
    expect(TAROT_CARDS.filter((c) => c.arcana === 'major')).toHaveLength(22)
    for (const suit of ['wands', 'cups', 'swords', 'pentacles']) {
      expect(TAROT_CARDS.filter((c) => c.arcana === 'minor' && c.suit === suit)).toHaveLength(14)
    }
  })

  it('id 唯一，且大牌無 suit、小牌有 suit', () => {
    expect(new Set(TAROT_CARDS.map((c) => c.id)).size).toBe(78)
    for (const c of TAROT_CARDS) {
      expect(c.id).toMatch(/^[a-z0-9-]+$/)
      expect(c.suit !== undefined).toBe(c.arcana === 'minor')
    }
  })

  it('upright 非空；reversed 非空或明確為 null（原書無條文：僅 cups-02）', () => {
    for (const c of TAROT_CARDS) {
      expect(c.upright.trim().length).toBeGreaterThan(0)
      if (c.reversed !== null) expect(c.reversed.trim().length).toBeGreaterThan(0)
    }
    expect(TAROT_CARDS.filter((c) => c.reversed === null).map((c) => c.id)).toEqual(['cups-02'])
  })

  it('原文沒有殘留分頁標記、零寬字元或 HTML', () => {
    for (const c of TAROT_CARDS) {
      for (const text of [c.upright, c.reversed ?? '']) {
        expect(text).not.toMatch(/[­​<>]|Divinatory Meanings|Reversed[:;]/)
      }
    }
  })

  it('cardById 查得到，查不到會丟錯', () => {
    expect(cardById('major-00-fool').nameEn).toBe('The Fool')
    expect(cardById('wands-king').nameZh).toBe('權杖國王')
    expect(() => cardById('nope')).toThrow()
  })

  it('meta 有出處與授權', () => {
    expect(TAROT_META.source).toContain('wikisource.org')
    expect(TAROT_META.license).toContain('公有領域')
    expect(TAROT_META.processing).toContain('非原典')
  })

  it('凱爾特十字：十個位置，順序 1..10，key 唯一，說明非空', () => {
    expect(CELTIC_CROSS_POSITIONS.map((p) => p.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(new Set(CELTIC_CROSS_POSITIONS.map((p) => p.key)).size).toBe(10)
    for (const p of CELTIC_CROSS_POSITIONS) expect(p.text.length).toBeGreaterThan(20)
  })

  // 第二來源：sacred-texts 轉錄（以 archive.org 存檔取得）
  // https://archive.org/download/a.-e.-waite-the-pictorial-key-to-the-tarot/A.E.%20Waite%20-%20The%20Pictorial%20Key%20to%20the%20Tarot_djvu.txt
  // 期望值是從該檔實際抓到的文字（原檔以 "--" 代替破折號、斷行位置不同，故比對時忽略標點空白）。
  describe('抽查：與第二來源（sacred-texts）逐字相符', () => {
    it('愚者正位與逆位', () => {
      const c = cardById('major-00-fool')
      expect(norm(c.upright)).toBe(norm('Folly, mania, extravagance, intoxication, delirium, frenzy, bewrayment.'))
      expect(norm(c.reversed!)).toBe(norm('Negligence, absence, distribution, carelessness, apathy, nullity, vanity.'))
    })

    it('死神逆位', () => {
      expect(norm(cardById('major-13-death').reversed!)).toBe(
        norm('Inertia, sleep, lethargy, petrifaction, somnambulism; hope destroyed.'),
      )
    })

    it('寶劍三正位與逆位', () => {
      const c = cardById('swords-03')
      expect(norm(c.upright)).toBe(
        norm(
          'Removal, absence, delay, division, rupture, dispersion, and all that the design signifies naturally, being too simple and obvious to call for specific enumeration.',
        ),
      )
      expect(norm(c.reversed!)).toBe(norm('Mental alienation, error, loss, distraction, disorder, confusion.'))
    })

    it('錢幣四（來源把逆位標記誤植為 "Reversed;"，解析後應正確拆開）', () => {
      const c = cardById('pentacles-04')
      expect(norm(c.upright)).toBe(norm('The surety of possessions, cleaving to that which one has, gift, legacy, inheritance.'))
      expect(norm(c.reversed!)).toBe(norm('Suspense, delay, opposition.'))
    })

    it('凱爾特十字第三位 This crowns him', () => {
      const p = CELTIC_CROSS_POSITIONS.find((x) => x.order === 3)!
      expect(norm(p.text)).toBe(
        norm(
          "Turn up the Third Card; place it above the Significator, and say: This crowns him. It represents (a) the Querent's aim or ideal in the matter; (b) the best that can be achieved under the circumstances, but that which has not yet been made actual.",
        ),
      )
    })
  })
})
