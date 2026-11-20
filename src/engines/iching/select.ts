import type { IchingChart } from './index'

/** 選出的文本引用：哪一卦、哪一類文本、主輔角色。 */
export type TextRef =
  | { hexagram: string; kind: 'judgment'; role: '主' | '輔' }
  | { hexagram: string; kind: 'yao'; position: number; role: '主' | '輔' }
  | { hexagram: string; kind: 'yong'; role: '主' | '輔' }

type MinimalChart = Pick<IchingChart, 'primary' | 'changing' | 'relating'>

const POSITIONS = [1, 2, 3, 4, 5, 6]

function yaoRef(hexagram: string, position: number, role: '主' | '輔'): TextRef {
  return { hexagram, kind: 'yao', position, role }
}

function judgmentRef(hexagram: string, role: '主' | '輔'): TextRef {
  return { hexagram, kind: 'judgment', role }
}

function yongRef(hexagram: string, role: '主' | '輔'): TextRef {
  return { hexagram, kind: 'yong', role }
}

function unchangedPositions(changing: number[]): number[] {
  return POSITIONS.filter((p) => !changing.includes(p))
}

/**
 * 朱熹《易學啟蒙·考變占》變爻選文規則。
 * 以變爻數為索引，直接查表取得對應的 TextRef[]，避免多層 if。
 */
const selectors: ((chart: MinimalChart) => TextRef[])[] = [
  // 0 變：本卦卦辭（主）
  (c) => [judgmentRef(c.primary.name, '主')],

  // 1 變：本卦該變爻爻辭（主）
  (c) => [yaoRef(c.primary.name, c.changing[0], '主')],

  // 2 變：本卦兩變爻，上面那一爻為主，下面為輔
  (c) => {
    const [lower, upper] = c.changing
    return [yaoRef(c.primary.name, upper, '主'), yaoRef(c.primary.name, lower, '輔')]
  },

  // 3 變：本卦卦辭（主）、之卦卦辭（輔）
  (c) => {
    if (!c.relating) throw new Error('三變必須有之卦')
    return [judgmentRef(c.primary.name, '主'), judgmentRef(c.relating.name, '輔')]
  },

  // 4 變：之卦兩個不變爻，下面那一爻為主，上面為輔
  (c) => {
    if (!c.relating) throw new Error('四變必須有之卦')
    const [lower, upper] = unchangedPositions(c.changing)
    return [yaoRef(c.relating.name, lower, '主'), yaoRef(c.relating.name, upper, '輔')]
  },

  // 5 變：之卦唯一不變爻的爻辭（主）
  (c) => {
    if (!c.relating) throw new Error('五變必須有之卦')
    const [pos] = unchangedPositions(c.changing)
    return [yaoRef(c.relating.name, pos, '主')]
  },

  // 6 變：乾→用九，坤→用六，其餘→之卦卦辭
  (c) => {
    if (c.primary.name === '乾') return [yongRef('乾', '主')]
    if (c.primary.name === '坤') return [yongRef('坤', '主')]
    if (!c.relating) throw new Error('六變非乾坤必須有之卦')
    return [judgmentRef(c.relating.name, '主')]
  },
]

/** 依朱熹《易學啟蒙·考變占》選出應引用的卦辭、爻辭或用九／用六。 */
export function selectTexts(chart: MinimalChart): TextRef[] {
  const count = chart.changing.length
  if (count < 0 || count > 6) throw new Error(`變爻數不合理：${count}`)
  return selectors[count](chart)
}
