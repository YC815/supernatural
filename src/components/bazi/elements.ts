import type { Element } from '@/data/bazi'

/**
 * 五行分色：色相各自一個 --el，再往 --foreground 混 35%，
 * 淺色底會偏深、深色底會偏亮，兩邊對比都夠讀。
 */
const mix = 'text-[color-mix(in_oklch,var(--el)_65%,var(--foreground))]'

export const ELEMENT_TEXT: Record<Element, string> = {
  木: `[--el:oklch(0.62_0.17_150)] ${mix}`,
  火: `[--el:oklch(0.62_0.21_28)] ${mix}`,
  土: `[--el:oklch(0.65_0.13_75)] ${mix}`,
  金: `[--el:oklch(0.7_0.12_95)] ${mix}`,
  水: `[--el:oklch(0.6_0.15_240)] ${mix}`,
}

export const ELEMENT_BAR: Record<Element, string> = {
  木: 'bg-[oklch(0.62_0.17_150)]',
  火: 'bg-[oklch(0.62_0.21_28)]',
  土: 'bg-[oklch(0.65_0.13_75)]',
  金: 'bg-[oklch(0.7_0.12_95)]',
  水: 'bg-[oklch(0.6_0.15_240)]',
}

export const ELEMENTS: readonly Element[] = ['木', '火', '土', '金', '水']

/** 天干、地支的五行（固定對照表，僅供上色）。 */
export const STEM_ELEMENT: Record<string, Element> = {
  甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水',
}

export const BRANCH_ELEMENT: Record<string, Element> = {
  寅: '木', 卯: '木', 巳: '火', 午: '火', 辰: '土', 戌: '土', 丑: '土', 未: '土',
  申: '金', 酉: '金', 亥: '水', 子: '水',
}

export function elementClass(char: string): string {
  const el = STEM_ELEMENT[char] ?? BRANCH_ELEMENT[char]
  return el ? ELEMENT_TEXT[el] : ''
}
