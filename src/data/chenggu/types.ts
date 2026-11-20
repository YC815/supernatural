export interface ChengguPoem {
  /** 總骨重，單位錢（21 = 二兩一錢） */
  weight: number
  /** 例：'二兩一錢'、'三兩' */
  label: string
  /** 四句歌訣原文（標點統一，見 meta.processing） */
  poem: string
}

export interface ChengguPoemDataset {
  meta: { title: string; source: string; version: string; license: string; processing: string }
  entries: ChengguPoem[]
}

export interface ChengguWeightDataset {
  meta: { title: string; source: string; version: string; license: string; unit: string }
  /** 干支 → 錢 */
  year: Record<string, number>
  /** 農曆 1–12 月，index 0 = 正月 */
  month: number[]
  /** 農曆初一至三十，index 0 = 初一 */
  day: number[]
  /** 子丑寅卯辰巳午未申酉戌亥，index 0 = 子 */
  hour: number[]
}
