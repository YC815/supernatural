export type PalaceName = '坎' | '坤' | '震' | '巽' | '中' | '乾' | '兌' | '艮' | '離'

export interface JiuxingStar {
  /** 1–9 */
  number: number
  name: string
  element: string
  /** 洛書原位（後天八卦宮），五黃為中 */
  palace: PalaceName
  direction: string
}

export interface PalaceText {
  text: string
  source: string
}

export interface JiuxingDataset {
  meta: { title: string; source: string; version: string; license: string; processing: string }
  stars: JiuxingStar[]
  palaces: Record<PalaceName, PalaceText>
}
