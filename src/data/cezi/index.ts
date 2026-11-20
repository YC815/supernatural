/**
 * 測字資料。出處、版本、授權記在各 JSON 的 meta 欄位（JSON 不能寫註解）。
 *  - unihan.json：Unicode Unihan（部首、總筆畫、簡繁變體），Unicode License v3
 *  - micha.json：《測字秘牒》（程省，清；維基文庫轉錄，簡體字形），原書公有領域
 *  - split.json：可拆分字的部件表，本專案手列（開發時由 LLM 撰寫，尚未人工校訂）
 * 康熙筆畫唯讀引用 `@/data/name`（breezyreeds/kangxi-strokecount，MIT）。
 */
import { kangxiStrokes } from '@/data/name'
import micha from './micha.json'
import split from './split.json'
import unihan from './unihan.json'

export const UNIHAN_META = unihan.meta
export const MICHA_META = micha.meta
export const SPLIT_META = split.meta

export const MICHA_SOURCE = '測字秘牒（程省）'

export type MichaSection = 'ge' | 'shuangju' | 'san'

const RADICAL_OF = new Map<string, number>()
const UNIHAN_STROKES = new Map<string, number>()
for (const [key, chars] of Object.entries(unihan.groups as Record<string, string>)) {
  const [rad, total] = key.split('.').map(Number)
  for (const ch of chars) {
    RADICAL_OF.set(ch, rad)
    UNIHAN_STROKES.set(ch, total)
  }
}

const VARIANTS = unihan.variants as Record<string, string>
const SPLIT = split.entries as Record<string, string[]>
const MICHA: Record<MichaSection, Record<string, string[]>> = {
  ge: micha.ge,
  shuangju: micha.shuangju,
  san: micha.san,
}

/** 康熙部首 1–214 的字（取自 Unicode 康熙部首區 U+2F00 正規化）。 */
export const KANGXI_RADICALS: readonly string[] = Array.from({ length: 214 }, (_, i) =>
  String.fromCodePoint(0x2f00 + i).normalize('NFKC'),
)

/** 該字及其簡繁變體，本字在前。 */
export function forms(ch: string): string[] {
  return [ch, ...Array.from(VARIANTS[ch] ?? '')]
}

/** Unihan 部首編號；本字查不到就依序試變體。 */
export function radicalOf(ch: string): { num: number; char: string } | undefined {
  for (const f of forms(ch)) {
    const num = RADICAL_OF.get(f)
    if (num !== undefined) return { num, char: KANGXI_RADICALS[num - 1] }
  }
  return undefined
}

/** 康熙筆畫（姓名學資料）；本字沒有就依序試簡繁變體，借用時以 via 記下字形。 */
export function kangxiOf(ch: string): { count: number; via?: string } | undefined {
  for (const f of forms(ch)) {
    const count = kangxiStrokes(f)
    if (count !== undefined) return f === ch ? { count } : { count, via: f }
  }
  return undefined
}

/** Unihan kTotalStrokes（現行字形筆畫，只對該字本身，不看變體）。 */
export function unihanStrokes(ch: string): number | undefined {
  return UNIHAN_STROKES.get(ch)
}

/** 部件拆分；表裡沒有就回 undefined。簡繁變體也會試。 */
export function splitOf(ch: string): { char: string; parts: string[] } | undefined {
  for (const f of forms(ch)) {
    const parts = SPLIT[f]
    if (parts) return { char: f, parts }
  }
  return undefined
}

export interface MichaHit {
  /** 命中的字形（《測字秘牒》用簡體） */
  char: string
  texts: string[]
}

/** 《測字秘牒》某卷中某字的條文；簡繁變體都試，回第一個命中的字形。 */
export function michaLookup(section: MichaSection, ch: string): MichaHit | undefined {
  for (const f of forms(ch)) {
    const texts = MICHA[section][f]
    if (texts) return { char: f, texts }
  }
  return undefined
}

export const SPLIT_COUNT = Object.keys(SPLIT).length
