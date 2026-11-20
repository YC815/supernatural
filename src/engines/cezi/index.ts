/**
 * 測字：取問題文字中第一個漢字，依寫死規則查表。不使用亂數、不讓 LLM 拆字。
 *  - 筆畫：康熙筆畫（姓名學資料），查不到才用 Unihan 總筆畫
 *  - 部首：Unihan kRSUnicode
 *  - 拆字：本專案手列的部件表，沒有收的字就不拆，chart.missing 標記
 *  - 斷語：《測字秘牒》卷三、四、五原文（簡體字形，簡繁變體對照）
 */
import type { Engine, Fact, Focus, QuestionInput } from '@/core/types'
import {
  MICHA_SOURCE,
  kangxiOf,
  michaLookup,
  radicalOf,
  splitOf,
  unihanStrokes,
  type MichaSection,
} from '@/data/cezi'

export type Wuxing = '木' | '火' | '土' | '金' | '水'
export type Missing = 'strokes' | 'radical' | 'split'

export interface CeziChart {
  /** 原問題文字 */
  text: string
  /** 所測之字（問題中第一個漢字）；問題沒有漢字為 null */
  char: string | null
  strokes: {
    count: number
    /** kangxi：康熙筆畫；unihan：查無康熙筆畫，改用 Unihan 總筆畫 */
    source: 'kangxi' | 'unihan'
    /** 康熙筆畫是借用簡繁變體字形查得時，記下該字形 */
    via?: string
    parity: '奇' | '偶'
    wuxing: Wuxing
  } | null
  radical: { num: number; char: string; wuxing: Wuxing | null } | null
  /** 部件拆分；表裡沒有為 null */
  split: { char: string; parts: string[] } | null
  /** 查不到的項目 */
  missing: Missing[]
}

const HAN = /[㐀-䶿一-鿿\u{20000}-\u{2fa1f}]/u

/** 問題文字中第一個漢字；沒有回 null。 */
export function firstHan(text: string): string | null {
  return text.match(HAN)?.[0] ?? null
}

const STROKE_WUXING: Wuxing[] = ['水', '木', '木', '火', '火', '土', '土', '金', '金', '水']

/** 筆畫尾數：1,2 木 3,4 火 5,6 土 7,8 金 9,0 水。 */
export const strokeWuxing = (n: number): Wuxing => STROKE_WUXING[n % 10]

/** 只收字形明確的部首：康熙部首編號 → 五行。 */
const RADICAL_WUXING: Record<number, Wuxing> = {
  75: '木', // 木
  140: '木', // 艸
  118: '木', // 竹
  115: '木', // 禾
  85: '水', // 水
  173: '水', // 雨
  86: '火', // 火
  32: '土', // 土
  167: '金', // 金
}

export const radicalWuxing = (num: number): Wuxing | null => RADICAL_WUXING[num] ?? null

function strokesOf(ch: string): CeziChart['strokes'] {
  const kx = kangxiOf(ch)
  const count = kx?.count ?? unihanStrokes(ch)
  if (count === undefined) return null
  return {
    count,
    source: kx ? 'kangxi' : 'unihan',
    ...(kx?.via ? { via: kx.via } : {}),
    parity: count % 2 === 1 ? '奇' : '偶',
    wuxing: strokeWuxing(count),
  }
}

/** 用寫死規則排盤；與 ctx 無關。 */
export function chartOf(text: string): CeziChart {
  const char = firstHan(text)
  if (char === null) return { text, char, strokes: null, radical: null, split: null, missing: [] }
  const strokes = strokesOf(char)
  const rad = radicalOf(char)
  const radical = rad ? { ...rad, wuxing: radicalWuxing(rad.num) } : null
  const split = splitOf(char) ?? null
  const missing: Missing[] = []
  if (!strokes) missing.push('strokes')
  if (!radical) missing.push('radical')
  if (!split) missing.push('split')
  return { text, char, strokes, radical, split, missing }
}

const SECTION_LABEL: Record<MichaSection, string> = {
  ge: '卷三·測字取格大法',
  shuangju: '卷四·雙句格法',
  san: '卷五·測字散格法',
}

function annotate(chart: CeziChart, focus: Focus): Fact[] {
  const { char } = chart
  if (char === null) return []
  const topics = [focus.topic]
  const facts: Fact[] = []

  if (chart.strokes) {
    const s = chart.strokes
    const basis =
      s.source === 'kangxi'
        ? `康熙筆畫${s.via ? `（借「${s.via}」字形）` : ''}`
        : 'Unihan 總筆畫（查無康熙筆畫）'
    facts.push({
      id: `cezi.strokes.${char}`,
      statement: `「${char}」${s.count} 畫（${basis}），${s.parity}數；筆畫尾數 ${s.count % 10} 屬${s.wuxing}。`,
      source: 'Unihan 與康熙筆畫（程式計算）',
      polarity: null,
      topics,
    })
  }
  if (chart.radical) {
    const r = chart.radical
    const wx = r.wuxing ? `，部首五行屬${r.wuxing}` : ''
    facts.push({
      id: `cezi.radical.${char}`,
      statement: `「${char}」屬部首「${r.char}」（康熙部首第 ${r.num} 部）${wx}。`,
      source: 'Unihan·kRSUnicode',
      polarity: null,
      topics,
    })
  }
  if (chart.split) {
    facts.push({
      id: `cezi.split.${char}`,
      statement: `「${char}」可拆為 ${chart.split.parts.join('＋')}。`,
      source: '本專案拆字表',
      polarity: null,
      topics,
    })
  }

  const push = (section: MichaSection, ch: string) => {
    const hit = michaLookup(section, ch)
    if (!hit) return
    hit.texts.forEach((text, i) =>
      facts.push({
        id: `cezi.${section}.${hit.char}.${i + 1}`,
        statement: text,
        source: `${MICHA_SOURCE}·${SECTION_LABEL[section]}·${hit.char}`,
        polarity: null,
        topics,
      }),
    )
  }
  push('ge', char)
  push('shuangju', char)
  // 散格：字本身與拆出的部件；偏旁寫法（氵、忄…）直接以該字形查
  const seen = new Set<string>()
  for (const ch of [char, ...(chart.split?.parts ?? [])]) {
    if (seen.has(ch)) continue
    seen.add(ch)
    push('san', ch)
  }
  return facts
}

export const cezi: Engine<QuestionInput, CeziChart> = {
  id: 'cezi',
  kind: 'divination',
  version: '1.0.0',
  school: {
    char: '取問題文字中第一個漢字；沒有漢字則 chart.char 為 null、不出斷語',
    strokes: '康熙筆畫（姓名學資料），查不到才用 Unihan 總筆畫；簡體字借繁體字形查',
    wuxing: '筆畫尾數 1,2 木、3,4 火、5,6 土、7,8 金、9,0 水；部首五行只收木艸竹禾（木）、水雨（水）、火（火）、土（土）、金（金）',
    radical: 'Unihan kRSUnicode 的康熙部首',
    split: '手列拆字表，沒收的字不拆並在 chart.missing 標記；不由 LLM 拆字',
    verses: '《測字秘牒》卷三、四、五原文，維基文庫簡體字形，簡繁變體對照；原書無部首斷語',
    rng: '不使用亂數',
  },
  cast(input: QuestionInput): CeziChart {
    return chartOf(input.text)
  },
  annotate,
}
