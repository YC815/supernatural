import type { CreateDivinationRequest } from '@/app/api/contracts'
import type { Timeframe, Topic } from '@/core/types'
import type { SpreadId } from '@/engines/tarot'

export type TopicChoice = Topic | 'auto'
export type TimeframeChoice = Timeframe | 'auto'

export interface FormState {
  text: string
  topic: TopicChoice
  timeframe: TimeframeChoice
  spread: SpreadId
  /** 空字串 = 不帶入個人檔案 */
  profileId: string
}

export type Phase = 'form' | 'submitting' | 'done' | 'error'

export interface State {
  phase: Phase
  form: FormState
  seed: string
  /** 每次送出遞增，讓 effect 不會重複送 */
  attempt: number
  error: string | null
  /** 成功後的紀錄 id，done 階段用 */
  doneId: string | null
}

export type Action =
  | { type: 'form'; patch: Partial<FormState> }
  | { type: 'begin'; seed: string }
  | { type: 'succeeded'; id: string }
  | { type: 'failed'; message: string }
  | { type: 'cancel' }
  | { type: 'retry' }
  | { type: 'restart' }
  /** 頁面被 Activity 藏起來（導到別頁） */
  | { type: 'hidden' }

export const initialState: State = {
  phase: 'form',
  form: { text: '', topic: 'auto', timeframe: 'auto', spread: 'three', profileId: '' },
  seed: '',
  attempt: 0,
  error: null,
  doneId: null,
}

export const canBegin = (form: FormState): boolean => form.text.trim().length > 0

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'form':
      return { ...state, form: { ...state.form, ...action.patch } }
    case 'begin':
      if (!canBegin(state.form)) return state
      return { ...state, phase: 'submitting', seed: action.seed, attempt: state.attempt + 1, error: null }
    case 'succeeded':
      return { ...state, phase: 'done', doneId: action.id }
    case 'cancel':
      return state.phase === 'submitting' ? { ...state, phase: 'form' } : state
    case 'failed':
      return { ...state, phase: 'error', error: action.message }
    case 'retry':
      return { ...state, phase: 'submitting', attempt: state.attempt + 1, error: null }
    case 'restart':
      return { ...state, phase: 'form', error: null }
    case 'hidden':
      // done 已經跳到結果頁；保留 attempt 讓送出 effect 的去重仍有效，保留牌陣與個人檔案偏好。
      if (state.phase !== 'done') return state
      return {
        ...initialState,
        attempt: state.attempt,
        form: { ...initialState.form, spread: state.form.spread, profileId: state.form.profileId },
      }
  }
}

/**
 * 五套卜卦都由後端用 seed 起盤。後端沒收到牌陣時預設凱爾特十字，
 * 所以牌陣一律明確送出，才能讓「三張」成為預設。
 */
export function buildRequest(state: State): CreateDivinationRequest {
  const { form, seed } = state
  const request: CreateDivinationRequest = {
    text: form.text.trim(),
    seed,
    rituals: { tarot: { input: { spread: form.spread } } },
  }
  if (form.topic !== 'auto') request.topic = form.topic
  if (form.timeframe !== 'auto') request.timeframe = form.timeframe
  if (form.profileId) request.profileId = form.profileId
  return request
}
