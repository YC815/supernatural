/**
 * 姓名學五格（熊崎式、假數派）。
 * 五格與外格規則、超過 81 減 80，移植自 shunshi-ai/naming-mcp `packages/naming-core/src/lib/wuge.ts`（MIT）。
 * 不實作「數字字依數值算筆畫」（找不到出處）；姓名含數字或查不到康熙筆畫的字一律丟錯。
 */
import type { BirthInput, Engine, Fact, Focus, Polarity } from '@/core/types'
import {
  COMPOUND_SURNAMES,
  NAMING_SOURCE,
  kangxiStrokes,
  sancaiEntry,
  shuliEntry,
} from '@/data/name'

export type GridKey = 'tian' | 'ren' | 'di' | 'wai' | 'zong'
export type Wuxing = '木' | '火' | '土' | '金' | '水'

export const GRID_LABEL: Record<GridKey, string> = {
  tian: '天格',
  ren: '人格',
  di: '地格',
  wai: '外格',
  zong: '總格',
}
export const GRID_ORDER: GridKey[] = ['tian', 'ren', 'di', 'wai', 'zong']

export type Grids = Record<GridKey, number>

export interface NameChar {
  char: string
  strokes: number
}

export interface NameChart {
  fullName: string
  surname: NameChar[]
  given: NameChar[]
  /** 五格數值（總格為實際筆畫加總，未折 80） */
  grids: Grids
  /** 各格尾數對應的五行 */
  wuxing: Record<GridKey, Wuxing>
  sancai: { combo: string; level: string; text: string }
}

const WUXING: Wuxing[] = ['水', '木', '木', '火', '火', '土', '土', '金', '金', '水']

/** 1,2 木 3,4 火 5,6 土 7,8 金 9,0 水 */
export const gridWuxing = (n: number): Wuxing => WUXING[n % 10]

/** 熊崎式五格；單姓天格姓+1、單名地格名+1（假數），總格不含假數。 */
export function wuge(surname: number[], given: number[]): Grids {
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
  const s = surname
  const g = given
  const tian = s.length === 1 ? s[0] + 1 : s[0] + s[1]
  const ren = s[s.length - 1] + g[0]
  const di = g.length === 1 ? g[0] + 1 : g[0] + g[1]
  const zong = sum(s) + sum(g)
  let wai: number
  if (s.length === 1 && g.length === 1) wai = 2
  else if (s.length === 1) wai = g[g.length - 1] + 1
  else if (g.length === 1) wai = s[0] + 1
  else wai = s[0] + g[g.length - 1]
  return { tian, ren, di, wai, zong }
}

function splitName(fullName: string): { surname: string[]; given: string[] } {
  const chars = Array.from(fullName)
  const compound = chars.length >= 3 && COMPOUND_SURNAMES.includes(chars.slice(0, 2).join(''))
  const surname = chars.slice(0, compound ? 2 : 1)
  const given = chars.slice(surname.length)
  if (given.length < 1) throw new Error(`姓名「${fullName}」沒有名字部分，無法算姓名學`)
  if (given.length > 2) throw new Error(`姓名「${fullName}」名字超過兩字，姓名學五格只支援單名或雙名`)
  return { surname, given }
}

function toChar(ch: string): NameChar {
  const strokes = kangxiStrokes(ch)
  if (strokes === undefined) throw new Error(`查不到「${ch}」的康熙筆畫，無法算姓名學`)
  return { char: ch, strokes }
}

function cast(input: BirthInput): NameChart {
  const fullName = input.fullName?.trim()
  if (!fullName) throw new Error('沒有填姓名，無法算姓名學')
  const parts = splitName(fullName)
  const surname = parts.surname.map(toChar)
  const given = parts.given.map(toChar)
  const grids = wuge(
    surname.map((c) => c.strokes),
    given.map((c) => c.strokes),
  )
  const wuxing = Object.fromEntries(GRID_ORDER.map((k) => [k, gridWuxing(grids[k])])) as Record<GridKey, Wuxing>
  const combo = `${wuxing.tian}${wuxing.ren}${wuxing.di}`
  return { fullName, surname, given, grids, wuxing, sancai: { combo, ...sancaiEntry(combo) } }
}

const polarity = (level: string): Polarity => {
  if (level === '大吉' || level === '吉') return '吉'
  if (level === '凶' || level === '大凶') return '凶'
  return '平'
}

function annotate(chart: NameChart, focus: Focus): Fact[] {
  const facts = GRID_ORDER.map((k): Fact => {
    const n = chart.grids[k]
    const e = shuliEntry(n)
    return {
      id: `name.wuge.${GRID_LABEL[k]}`,
      statement: `${GRID_LABEL[k]}${n}（${chart.wuxing[k]}）：「${e.poem}」，${e.level}。${e.text}`,
      source: `${NAMING_SOURCE}·81 數理·${n > 81 ? n - 80 : n}`,
      // 天格由姓決定、不論吉凶
      polarity: k === 'tian' ? null : polarity(e.level),
      topics: [focus.topic],
    }
  })
  const { combo, level, text } = chart.sancai
  facts.push({
    id: `name.sancai.${combo}`,
    statement: `三才${combo}：${level}。${text}`,
    source: `${NAMING_SOURCE}·三才 125 表`,
    polarity: polarity(level),
    topics: [focus.topic],
  })
  return facts
}

export const name: Engine<BirthInput, NameChart> = {
  id: 'name',
  kind: 'natal',
  version: '1.0.0',
  school: {
    system: '熊崎式五格（假數派）',
    strokes: '康熙字典筆畫（breezyreeds/kangxi-strokecount）',
    interpretation: '81 數理與三才 125 表的解說為 naming-mcp 整理，非熊崎原典',
    numerals: '不實作數字字依數值算筆畫（找不到出處），含數字的姓名會丟錯',
  },
  cast,
  annotate,
}
