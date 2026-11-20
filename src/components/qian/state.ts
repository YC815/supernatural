import type { Bei } from '@/engines/qian'

/** 三段：請示 → 抽籤 → 確認；確認得聖筊即 done。 */
export type Phase = 'ask' | 'draw' | 'confirm' | 'done'

/** 動畫進行中的那一擲／那一抽；結果已決定，落定（settle）後才寫入紀錄。 */
export type Pending =
  | { kind: 'ask'; bei: Bei }
  | { kind: 'confirm'; bei: Bei }
  | { kind: 'shake'; lot: number }

export interface State {
  phase: Phase
  ask: Bei[]
  draws: { lot: number; confirm: Bei }[]
  /** 目前抽到、等待確認的籤號 */
  lot: number | null
  pending: Pending | null
  /** 最近一次落定的筊 */
  last: Bei | null
  /** 每次擲筊／搖籤的時間，長度同時是下一步的序號 */
  clickTimes: number[]
  /** 給畫面與 aria-live 的當前說明 */
  message: string
}

export type Action =
  | { type: 'throw'; bei: Bei; at: number }
  | { type: 'draw'; lot: number; at: number }
  | { type: 'settle' }

export const initialState: State = {
  phase: 'ask',
  ask: [],
  draws: [],
  lot: null,
  pending: null,
  last: null,
  clickTimes: [],
  message: '默念問題，然後擲筊請示。',
}

export const STAGES: { phase: Exclude<Phase, 'done'>; name: string }[] = [
  { phase: 'ask', name: '請示' },
  { phase: 'draw', name: '抽籤' },
  { phase: 'confirm', name: '確認' },
]

const PROGRESS: Record<Phase, number> = { ask: 0, draw: 34, confirm: 67, done: 100 }
export const progressOf = (phase: Phase) => PROGRESS[phase]

const ASK_MISS: Record<Exclude<Bei, '聖筊'>, string> = {
  笑筊: '笑筊：神明未表態，請重新默念問題，再擲一次。',
  陰筊: '陰筊：神明不允，請重新默念問題，再擲一次。',
}

function settleAsk(state: State, bei: Bei): State {
  const ask = [...state.ask, bei]
  if (bei === '聖筊') {
    return {
      ...state,
      ask,
      last: bei,
      phase: 'draw',
      message: '聖筊：神明允了。接著搖籤筒抽籤。',
    }
  }
  return { ...state, ask, last: bei, message: ASK_MISS[bei] }
}

function settleShake(state: State, lot: number): State {
  return {
    ...state,
    lot,
    last: null,
    phase: 'confirm',
    message: `抽到第 ${lot} 籤。再擲一筊，確認是不是這支籤。`,
  }
}

function settleConfirm(state: State, bei: Bei): State {
  const lot = state.lot ?? 0
  const draws = [...state.draws, { lot, confirm: bei }]
  if (bei === '聖筊') {
    return { ...state, draws, last: bei, phase: 'done', message: `聖筊：第 ${lot} 籤定籤。` }
  }
  return {
    ...state,
    draws,
    last: bei,
    lot: null,
    phase: 'draw',
    message: `${bei}：第 ${lot} 籤不是這支，籤放回筒中，請重新抽籤。`,
  }
}

function settle(state: State): State {
  const p = state.pending
  if (!p) return state
  const next = { ...state, pending: null }
  switch (p.kind) {
    case 'ask':
      return settleAsk(next, p.bei)
    case 'shake':
      return settleShake(next, p.lot)
    case 'confirm':
      return settleConfirm(next, p.bei)
  }
}

export function reducer(state: State, action: Action): State {
  if (action.type === 'settle') return settle(state)
  if (state.pending) return state
  const clickTimes = [...state.clickTimes, action.at]
  if (action.type === 'throw' && (state.phase === 'ask' || state.phase === 'confirm')) {
    return { ...state, clickTimes, pending: { kind: state.phase, bei: action.bei } }
  }
  if (action.type === 'draw' && state.phase === 'draw') {
    return { ...state, clickTimes, last: null, pending: { kind: 'shake', lot: action.lot } }
  }
  return state
}
