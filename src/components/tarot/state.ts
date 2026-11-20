/** 塔羅儀式的單一 reducer 狀態。 */

export interface Pick {
  /** 點選的是牌序（deck）裡第幾張 */
  deckIndex: number
  cardId: string
  reversed: boolean
  /** 點擊時間（Date.now） */
  at: number
}

export interface State {
  total: number
  picks: Pick[]
  /** 已翻完、落定的張數；小於 picks.length 代表正在翻牌 */
  settled: number
  /** 牌堆裡目前持有鍵盤焦點（roving tabindex）的牌序位置 */
  focus: number
}

export type Action =
  | { type: 'pick'; pick: Pick }
  | { type: 'settle' }
  | { type: 'focus'; index: number }

export const DECK_SIZE = 78

export function init(total: number): State {
  return { total, picks: [], settled: 0, focus: 0 }
}

export const isFlipping = (s: State) => s.picks.length > s.settled
export const isComplete = (s: State) => s.settled === s.total

/** 從 from 往兩側找最近一張還沒被選的牌。 */
export function nearestFree(taken: number[], from: number, size: number): number {
  for (let d = 1; d < size; d++) {
    for (const i of [from + d, from - d]) {
      if (i >= 0 && i < size && !taken.includes(i)) return i
    }
  }
  return from
}

/** 沿方向找下一張未被選的牌；到頭就停在原處。 */
export function stepFree(taken: number[], from: number, dir: 1 | -1, size: number): number {
  let i = from + dir
  while (i >= 0 && i < size && taken.includes(i)) i += dir
  return i >= 0 && i < size ? i : from
}

function pick(state: State, p: Pick): State {
  const taken = state.picks.map((x) => x.deckIndex)
  if (isFlipping(state) || state.picks.length >= state.total || taken.includes(p.deckIndex)) {
    return state
  }
  const next = [...taken, p.deckIndex]
  return {
    ...state,
    picks: [...state.picks, p],
    focus: nearestFree(next, p.deckIndex, DECK_SIZE),
  }
}

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'pick':
      return pick(state, action.pick)
    case 'settle':
      return { ...state, settled: state.picks.length }
    case 'focus':
      return { ...state, focus: action.index }
  }
}
