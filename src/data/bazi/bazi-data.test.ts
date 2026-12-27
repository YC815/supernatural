import { describe, expect, it } from 'vitest'
import {
  DITIANSUI,
  DITIANSUI_META,
  ZIPING,
  ZIPING_META,
  QUYUN,
  QUYUN_META,
  ditiansuiByGan,
  quyunByGeju,
  zipingByGeju,
} from './index'
import type { DataMeta, Gan, Geju } from './index'

const GANS: Gan[] = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']
const GEJUS: Geju[] = ['正官格', '財格', '印格', '食神格', '偏官格', '傷官格', '陽刃格', '建祿月劫']

/**
 * 繁簡字形對照：第二來源（簡體轉錄）與本資料（繁體）逐字比對時，
 * 只容許下列純字形差異；任何其他差異都算不符。
 */
const SCRIPT_VARIANTS: ReadonlyArray<readonly [string, string]> = [
  ['參', '参'], ['靜', '静'], ['動', '动'], ['闢', '辟'], ['萬', '万'], ['溫', '温'],
  ['潤', '润'], ['軟', '软'], ['疊', '叠'], ['樂', '乐'], ['靈', '灵'], ['熱', '热'],
  ['則', '则'], ['剋', '克'], ['雖', '虽'], ['終', '终'], ['衝', '冲'], ['豈', '岂'],
  ['矯', '矫'], ['貴', '贵'], ['極', '极'], ['臨', '临'], ['親', '亲'], ['國', '国'],
  ['無', '无'], ['與', '与'], ['烏', '乌'], ['財', '财'], ['為', '为'], ['驛', '驿'],
  ['馬', '马'], ['類', '类'], ['祿', '禄'], ['別', '别'], ['間', '间'], ['當', '当'],
]
const VARIANT_SET = new Set(SCRIPT_VARIANTS.map(([t, s]) => t + s))

/** 逐字比對：相同，或僅為繁簡字形差異。 */
function sameModuloScript(traditional: string, simplified: string): boolean {
  const a = [...traditional]
  const b = [...simplified]
  return a.length === b.length && a.every((c, i) => c === b[i] || VARIANT_SET.has(c + b[i]))
}

function expectMeta(meta: DataMeta) {
  for (const k of ['title', 'source', 'version', 'license', 'processing'] as const) {
    expect(meta[k].length, `meta.${k}`).toBeGreaterThan(0)
  }
}

describe('滴天髓·天干論', () => {
  it('meta 欄位齊全', () => expectMeta(DITIANSUI_META))

  it('共 10 筆，依甲乙丙丁戊己庚辛壬癸排列，鍵齊全且唯一', () => {
    expect(DITIANSUI.map((e) => e.gan)).toEqual(GANS)
    for (const g of GANS) expect(ditiansuiByGan(g).gan).toBe(g)
  })

  it('每筆有五行、標題、非空正文；正文開頭是「干＋五行」，且不含注文標記', () => {
    for (const e of DITIANSUI) {
      expect(e.title).toBe(`${e.gan}${e.element}`)
      expect(e.text.startsWith(e.title)).toBe(true)
      expect(e.text.length).toBeGreaterThan(20)
      expect(e.text).not.toMatch(/[{}|\n:：（）]/)
    }
  })

  it('已知版本差異：丁火「抱乙而考」是維基文庫該版本所載（他本作「孝」），原文不改', () => {
    expect(ditiansuiByGan('丁').text).toContain('抱乙而考')
  })

  /**
   * 抽查對照第二來源（簡體轉錄）：
   * https://blog.sina.com.cn/s/blog_5f2fa9c50100mxp7.html 〈《滴天髓》原文〉天干段（2026-11-20 擷取）。
   * 各版本字句本就有出入（例：乙「跨雞／跨鳳」、庚「剛強／剛健」、壬「汪洋／通河」），
   * 故只抽查兩源字句完全一致（僅繁簡之差）的處。
   */
  it('抽查 3 處與第二來源一致：甲木前四句、戊土前四句、辛金整段', () => {
    const second = {
      甲: '甲木参天，脱胎要火，春不容金，秋不容土',
      戊: '戊土固重，既中且正，静翕动辟，万物司命',
      辛: '辛金软弱，温润而清，畏土之叠，乐水之盈，能扶社稷，能救生灵，热则喜母，寒则喜丁。',
    } as const
    expect(sameModuloScript(ditiansuiByGan('甲').text.slice(0, second.甲.length), second.甲)).toBe(true)
    expect(sameModuloScript(ditiansuiByGan('戊').text.slice(0, second.戊.length), second.戊)).toBe(true)
    expect(sameModuloScript(ditiansuiByGan('辛').text, second.辛)).toBe(true)
  })
})

describe('子平真詮八格', () => {
  it('meta 欄位齊全，並記錄來源已知錄入錯誤', () => {
    expectMeta(ZIPING_META)
    expect(ZIPING_META.knownIssues).toHaveLength(2)
  })

  it('共 8 筆，依原書篇序排列，格局鍵齊全且唯一', () => {
    expect(ZIPING.map((e) => e.geju)).toEqual(GEJUS)
    expect(ZIPING.map((e) => e.chapterNo)).toEqual([31, 33, 35, 37, 39, 41, 43, 45])
    expect(ZIPING.map((e) => e.chapter)).toEqual([
      '論正官', '論財', '論印綬', '論食神', '論偏官', '論傷官', '論陽刃', '論建祿月劫',
    ])
    for (const g of GEJUS) expect(zipingByGeju(g).geju).toBe(g)
  })

  it('每筆正文非空，且是單一段落（無換行、無 HTML）', () => {
    for (const e of ZIPING) {
      expect(e.text.length).toBeGreaterThan(30)
      expect(e.text).not.toMatch(/[\n<>&]/)
    }
  })

  /**
   * 抽查對照第二來源（文學100 簡體轉錄，每篇篇首段）：
   * 論正官 http://www.wenxue100.com/book_ShuShu/8_33.thtml
   * 論財   http://www.wenxue100.com/book_ShuShu/8_35.thtml
   * 論建祿月劫 http://www.wenxue100.com/book_ShuShu/8_47.thtml（皆 2026-11-20 擷取）
   */
  it('抽查 3 處與第二來源一致：論正官、論財、論建祿月劫第一段', () => {
    const second = {
      正官格:
        '官以克身，虽与七煞有别，终受彼制，何以切忌刑冲破害，尊之若是乎？岂知人生天地间，必无矫焉自尊之理，虽贵极天子，亦有天祖临之。正官者分所当尊，如在国有君，在家有亲，刑冲破害，以下犯上，乌乎可乎？',
      財格: '财为我克，使用之物也，以能生官，所以为美。为财帛，为妻妾，为才能，为驿马，皆财类也。',
      建祿月劫:
        '建禄者，月建逢禄堂也，禄即是劫。或以禄堂透出，即可依以用者，非也。故建禄与月劫，可同一格，不必加分，皆以透干支，别取财官煞食为用。',
    } as const
    for (const g of ['正官格', '財格', '建祿月劫'] as const) {
      expect(sameModuloScript(zipingByGeju(g).text, second[g]), g).toBe(true)
    }
  })

  /**
   * 兩處錄入錯誤在兩個獨立轉錄（ncc.com.tw、文學100）中同樣出現，屬坊間電子版沿襲，
   * 不是本專案擷取出錯；陽刃一處另見新浪博客轉載作「故為陽刃」
   * （https://blog.sina.com.cn/s/blog_e2f019670102ys5f.html）。原文不改，只在 meta 記錄。
   */
  it('已知錄入錯誤照原樣保留：偏官「百大貴之格」、陽刃「故為旭刃」', () => {
    expect(zipingByGeju('偏官格').text).toContain('百大貴之格')
    expect(zipingByGeju('陽刃格').text).toContain('故為旭刃')
  })
})

describe('子平真詮八格取運', () => {
  it('meta 欄位齊全，並記錄來源已知錄入錯誤', () => {
    expectMeta(QUYUN_META)
    expect(QUYUN_META.knownIssues).toHaveLength(2)
  })

  it('共 8 筆，篇序各接在本格篇之後，篇名為「<本格篇名>取運」', () => {
    expect(QUYUN.map((e) => e.geju)).toEqual(GEJUS)
    expect(QUYUN.map((e) => e.chapterNo)).toEqual(ZIPING.map((e) => e.chapterNo + 1))
    expect(QUYUN.map((e) => e.chapter)).toEqual(ZIPING.map((e) => `${e.chapter}取運`))
    for (const g of GEJUS) expect(quyunByGeju(g).geju).toBe(g)
  })

  it('每筆正文非空、單一段落，且出現「取運」或「運」字', () => {
    for (const e of QUYUN) {
      expect(e.text.length).toBeGreaterThan(30)
      expect(e.text).not.toMatch(/[\n<>&]/)
      expect(e.text).toContain('運')
    }
  })
})
