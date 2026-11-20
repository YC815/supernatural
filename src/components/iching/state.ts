import type { Fact, Timeframe, Topic } from '@/core/types'
import { chartFromTosses, iching } from '@/engines/iching'
import type { Coin, IchingChart } from '@/engines/iching'

export type Toss = [Coin, Coin, Coin]
export type Phase = 'ask' | 'toss' | 'result'

export interface Form {
  question: string
  topic: Topic
  timeframe: Timeframe
}

/** 擲錢過程；seed、clickTimes、tosses 之後可直接存檔重現。 */
export interface Session {
  seed: string
  clickTimes: number[]
  tosses: Toss[]
  /** 已落定、已畫出的爻數；小於 tosses.length 代表正在翻轉 */
  revealed: number
}

export interface Result {
  chart: IchingChart
  facts: Fact[]
}

export interface State {
  phase: Phase
  form: Form
  session: Session
  result: Result | null
}

export type Action =
  | { type: 'form'; patch: Partial<Form> }
  | { type: 'begin'; seed: string }
  | { type: 'toss'; toss: Toss; at: number }
  | { type: 'settle' }
  | { type: 'finish' }
  | { type: 'reset' }

export const LINE_COUNT = 6

const emptySession: Session = { seed: '', clickTimes: [], tosses: [], revealed: 0 }

export const initialState: State = {
  phase: 'ask',
  form: { question: '', topic: '其他', timeframe: '不限' },
  session: emptySession,
  result: null,
}

export function isRolling(s: Session): boolean {
  return s.tosses.length > s.revealed
}

function toss(state: State, action: Extract<Action, { type: 'toss' }>): State {
  const { session } = state
  if (isRolling(session) || session.tosses.length >= LINE_COUNT) return state
  return {
    ...state,
    session: {
      ...session,
      clickTimes: [...session.clickTimes, action.at],
      tosses: [...session.tosses, action.toss],
    },
  }
}

function finish(state: State): State {
  const { session, form } = state
  if (session.revealed < LINE_COUNT) return state
  const chart = chartFromTosses(session.tosses)
  const facts = iching.annotate(chart, { topic: form.topic, timeframe: form.timeframe })
  return { ...state, phase: 'result', result: { chart, facts } }
}

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'form':
      return { ...state, form: { ...state.form, ...action.patch } }
    case 'begin':
      return { ...state, phase: 'toss', session: { ...emptySession, seed: action.seed }, result: null }
    case 'toss':
      return toss(state, action)
    case 'settle':
      return { ...state, session: { ...state.session, revealed: state.session.tosses.length } }
    case 'finish':
      return finish(state)
    case 'reset':
      return { ...initialState }
  }
}
