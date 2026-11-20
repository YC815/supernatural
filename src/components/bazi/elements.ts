import type { Element } from '@/data/bazi'

export const ELEMENTS: readonly Element[] = ['木', '火', '土', '金', '水']

/** 天干、地支的五行（固定對照表，僅供上色）。 */
export const STEM_ELEMENT: Record<string, Element> = {
  甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水',
}

export const BRANCH_ELEMENT: Record<string, Element> = {
  寅: '木', 卯: '木', 巳: '火', 午: '火', 辰: '土', 戌: '土', 丑: '土', 未: '土',
  申: '金', 酉: '金', 亥: '水', 子: '水',
}

/**
 * 五行 chip：只用 token class（顏色由外殼 token 負責）。
 */
export const ELEMENT_CHIP: Record<Element, string> = {
  木: 'border-wood/40 bg-wood/15 text-wood',
  火: 'border-fire/40 bg-fire/15 text-fire',
  土: 'border-earth/40 bg-earth/15 text-earth',
  金: 'border-metal/40 bg-metal/15 text-metal',
  水: 'border-water/40 bg-water/15 text-water',
}

export const ELEMENT_BAR: Record<Element, string> = {
  木: 'bg-wood',
  火: 'bg-fire',
  土: 'bg-earth',
  金: 'bg-metal',
  水: 'bg-water',
}
