import { describe, expect, it } from 'vitest'
import { ZIWEI_STARS, ZIWEI_STAR_META, starText } from './index'

/**
 * 抽查來源：stars.json 由維基文庫《紫微斗數全書/卷一》（revision 7913704）機械擷取。
 * 下列抽查字串取自同一頁面渲染前的 wikitext 人工目視核對（維基文庫頁面）：
 *   https://zh.wikisource.org/wiki/紫微斗數全書/卷一
 * 未取得獨立第二來源：ctext.org 禁止自動抓取，網搜亦找不到其他站的逐字轉錄。
 * 因此這裡只能確認「擷取結果與同一來源一致」，不能保證維基文庫本身無誤字。
 */

describe('stars.json', () => {
  it('meta 欄位齊全', () => {
    for (const k of ['title', 'source', 'version', 'license', 'processing'] as const) {
      expect(ZIWEI_STAR_META[k].length).toBeGreaterThan(0)
    }
    expect(ZIWEI_STAR_META.source).toContain('zh.wikisource.org')
  })

  it('共 14 筆、星名唯一、順序同《諸星問答論》', () => {
    expect(ZIWEI_STARS.map((s) => s.name)).toEqual([
      '紫微', '天機', '太陽', '武曲', '天同', '廉貞', '天府', '太陰', '貪狼', '巨門', '天相', '天梁', '七殺', '破軍',
    ])
  })

  it('每筆以「<星名>」開頭、無空白與 wiki 標記、不含「希夷先生」', () => {
    for (const s of ZIWEI_STARS) {
      expect(s.text.startsWith(s.name), s.name).toBe(true)
      expect(s.text).not.toMatch(/[\s{}[\]<>|=]/)
      expect(s.text).not.toContain('希夷先生')
      expect(s.text).not.toContain('答曰')
    }
  })

  it('抽查：紫微起句、天機末句、天梁末句（天梁段原文有「希夷先生又曰」換段，不可混入）', () => {
    expect(starText('紫微')!.text.startsWith('紫微屬土，乃中天之尊星為帝座，主掌造化樞機，人生主宰。')).toBe(true)
    expect(starText('天機')!.text.endsWith('或守於身，更逢天梁，必有高藝隨身。習者宜詳玩之。')).toBe(true)
    expect(starText('天梁')!.text.endsWith('命或對宮有天梁主有壽，乃極吉之星。')).toBe(true)
  })

  it('抽查：天同全段', () => {
    expect(starText('天同')!.text).toBe(
      '天同星屬水，乃南方第四星也，為福德宮之主宰。復云：化福最喜遇吉曜，助福添祥，為人廉潔，貌稟清奇。有機樞無亢激，不怕七殺相侵，不怕諸殺同纏。限若逢之，一生得地，十二宮中皆曰福，無破定為祥。',
    )
  })
})
