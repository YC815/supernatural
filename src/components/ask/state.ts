import type { CreateDivinationRequest } from '@/app/api/contracts'
import type { Timeframe, Topic } from '@/core/types'
import type { SpreadId } from '@/engines/tarot'

export type TopicChoice = Topic | 'auto'
export type TimeframeChoice = Timeframe | 'auto'

/** 有儀式的三套，依序進行。梅花易數與卜卦占星由後端用提問時間起盤。 */
export const RITUAL_STEPS = ['iching', 'tarot', 'qian'] as const
export type RitualEngine = (typeof RITUAL_STEPS)[number]

export interface RitualEntry {
  input?: unknown
  chart?: unknown
  clickTimes?: number[]
}

export interface FormState {
  text: string
  topic: TopicChoice
  timeframe: TimeframeChoice
  spread: SpreadId
  /** 空字串 = 不帶入個人檔案 */
  profileId: string
}

export type Phase = 'form' | 'ritual' | 'submitting' | 'error'

export interface State {
  phase: Phase
  form: FormState
  seed: string
  /** 目前進行到 RITUAL_STEPS 的第幾步 */
  step: number
  rituals: Partial<Record<RitualEngine, RitualEntry>>
  /** 每次送出遞增，讓 effect 不會重複送 */
  attempt: number
  error: string | null
}

export type Action =
  | { type: 'form'; patch: Partial<FormState> }
  | { type: 'begin'; seed: string }
  /** entry 為 null 代表跳過，由後端代擲 */
  | { type: 'done'; engine: RitualEngine; entry: RitualEntry | null }
  | { type: 'failed'; message: string }
  | { type: 'retry' }
  | { type: 'restart' }

export const initialState: State = {
  phase: 'form',
  form: { text: '', topic: 'auto', timeframe: 'auto', spread: 'three', profileId: '' },
  seed: '',
  step: 0,
  rituals: {},
  attempt: 0,
  error: null,
}

export const canBegin = (form: FormState): boolean => form.text.trim().length > 0

function done(state: State, action: Extract<Action, { type: 'done' }>): State {
  if (state.phase !== 'ritual' || RITUAL_STEPS[state.step] !== action.engine) return state
  const rituals = action.entry ? { ...state.rituals, [action.engine]: action.entry } : state.rituals
  const step = state.step + 1
  const finished = step >= RITUAL_STEPS.length
  return {
    ...state,
    rituals,
    step,
    phase: finished ? 'submitting' : 'ritual',
    attempt: finished ? state.attempt + 1 : state.attempt,
  }
}

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'form':
      return { ...state, form: { ...state.form, ...action.patch } }
    case 'begin':
      if (!canBegin(state.form)) return state
      return { ...state, phase: 'ritual', seed: action.seed, step: 0, rituals: {}, error: null }
    case 'done':
      return done(state, action)
    case 'failed':
      return { ...state, phase: 'error', error: action.message }
    case 'retry':
      return { ...state, phase: 'submitting', attempt: state.attempt + 1, error: null }
    case 'restart':
      return { ...state, phase: 'form', step: 0, rituals: {}, error: null }
  }
}

/** 塔羅跳過儀式時仍要送牌陣選擇，後端才知道用哪個牌陣代擲。 */
export function tarotSkipEntry(spread: SpreadId): RitualEntry {
  return { input: { spread } }
}

export function buildRequest(state: State): CreateDivinationRequest {
  const { form, seed, rituals } = state
  const request: CreateDivinationRequest = { text: form.text.trim(), seed }
  if (form.topic !== 'auto') request.topic = form.topic
  if (form.timeframe !== 'auto') request.timeframe = form.timeframe
  if (form.profileId) request.profileId = form.profileId
  if (Object.keys(rituals).length > 0) request.rituals = rituals
  return request
}
