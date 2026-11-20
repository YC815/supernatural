/** 古典占星原典資料（Lilly《Christian Astrology》）的型別。natal、horary 共用。 */

export type AstroPlanetKey = 'Sun' | 'Moon' | 'Mercury' | 'Venus' | 'Mars' | 'Jupiter' | 'Saturn'

export interface LillyHouse {
  /** 宮位 1–12 */
  number: number
  /** 該宮標題之後、下一宮標題之前的原文（英文，原拼法） */
  statement: string
}

export interface LillyPlanet {
  id: AstroPlanetKey
  /** 原書章號，例：'VIII'（原書 Moon 章號寫作 'XIIII'） */
  chapter: string
  /** 該星 [NATURE] 段原文 */
  statement: string
}

/** 「Considerations before Judgment」各條。目前無可用的乾淨全文，故為空。 */
export interface LillyConsideration {
  /** 例：'moon-void-of-course' */
  slug: string
  statement: string
  /** 原書章節，例：'Book II Chap. XXXIII' */
  chapter: string
}

export interface LillyDataset {
  meta: {
    title: string
    source: string
    version: string
    license: string
    processing: string
  }
  houses: LillyHouse[]
  planets: LillyPlanet[]
  considerations: LillyConsideration[]
}
