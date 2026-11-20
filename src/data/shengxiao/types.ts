import type { Polarity } from '@/core/types'

export type TaisuiRelationKey = 'zhi' | 'chong' | 'xing' | 'zixing' | 'hai' | 'po' | 'sanhe' | 'liuhe'

export interface TaisuiText {
  name: string
  polarity: Polarity
  text: string
}

export interface ShengxiaoDataset {
  meta: { title: string; source: string; version: string; license: string; processing: string }
  zhi: string[]
  zodiac: string[]
  liuhe: [string, string][]
  sanhe: [string, string, string][]
  xing: [string, string][]
  zixing: string[]
  hai: [string, string][]
  po: [string, string][]
  taisui: Record<TaisuiRelationKey, TaisuiText>
  zodiacText: Record<'sanhe' | 'liuhe', { polarity: Polarity; text: string }>
}
