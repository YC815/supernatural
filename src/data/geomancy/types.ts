import type { Polarity } from '@/core/types'

export interface GeomancyMeta {
  title: string
  source: string
  version: string
  license: string
  processing: string
  note: string
}

export interface GeomancyFigure {
  /** 小寫連字號，例 'fortuna-major'、'caput' */
  id: string
  latin: string
  zh: string
  gloss: string
  /** 由上而下：火、風、水、土四行；1 單點、2 雙點 */
  rows: [number, number, number, number]
  element: '火' | '風' | '水' | '土'
  /** 龍首、龍尾原書不歸屬行星 */
  planet: string | null
  polarity: Polarity
  /** 原書第 28 頁分配行星與吉凶的原句（同行星兩象共用） */
  nature: string
  /** 第 1–12 宮的斷語原文；Cauda Draconis 為 null（見 CAUDA_STATEMENT） */
  houses: (string | null)[]
}

export interface GeomancyData {
  meta: GeomancyMeta
  cauda: string
  houseMeanings: string[]
  figures: GeomancyFigure[]
}
