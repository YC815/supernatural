import type { DivinationDetailResponse } from '@/app/api/contracts'
import type { EngineId } from '@/core/types'
import type { Stage1, Stage2 } from '@/llm/schemas'

/** 一個非同步資料格的狀態；unavailable＝後端回 503（沒設定 LLM）。 */
export type Slot<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'done'; data: T }
  | { status: 'error'; message: string }
  | { status: 'unavailable' }

export interface State {
  detail: { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: DivinationDetailResponse }
  interp: Partial<Record<EngineId, Slot<Stage1>>>
  integ: Slot<Stage2>
}

export type Action =
  | { type: 'loaded'; data: DivinationDetailResponse }
  | { type: 'load-failed'; message: string }
  | { type: 'interp-start'; engine: EngineId }
  | { type: 'interp-done'; engine: EngineId; data: Stage1 }
  | { type: 'interp-failed'; engine: EngineId; status: number; message: string }
  | { type: 'integ-start' }
  | { type: 'integ-done'; data: Stage2 }
  | { type: 'integ-failed'; status: number; message: string }

export const initialState: State = {
  detail: { status: 'loading' },
  interp: {},
  integ: { status: 'idle' },
}

export const LLM_UNAVAILABLE = 503

const failed = (status: number, message: string): Slot<never> =>
  status === LLM_UNAVAILABLE ? { status: 'unavailable' } : { status: 'error', message }

function loaded(data: DivinationDetailResponse): State {
  const stored = (data.interpretations ?? {}) as Partial<Record<EngineId, Stage1>>
  const interp: State['interp'] = {}
  for (const reading of data.readings) {
    const done = stored[reading.engine]
    interp[reading.engine] = done ? { status: 'done', data: done } : { status: 'idle' }
  }
  const integ: Slot<Stage2> = data.integration
    ? { status: 'done', data: data.integration }
    : { status: 'idle' }
  return { detail: { status: 'ready', data }, interp, integ }
}

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'loaded':
      return loaded(action.data)
    case 'load-failed':
      return { ...state, detail: { status: 'error', message: action.message } }
    case 'interp-start':
      return { ...state, interp: { ...state.interp, [action.engine]: { status: 'loading' } } }
    case 'interp-done':
      return {
        ...state,
        interp: { ...state.interp, [action.engine]: { status: 'done', data: action.data } },
      }
    case 'interp-failed':
      return {
        ...state,
        interp: { ...state.interp, [action.engine]: failed(action.status, action.message) },
      }
    case 'integ-start':
      return { ...state, integ: { status: 'loading' } }
    case 'integ-done':
      return { ...state, integ: { status: 'done', data: action.data } }
    case 'integ-failed':
      return { ...state, integ: failed(action.status, action.message) }
  }
}

/** 看事 engine 都已解讀完，才能做總整合。沒有看事盤時回 false。 */
export function readyToIntegrate(
  state: State,
  isDivination: (id: EngineId) => boolean,
): boolean {
  if (state.detail.status !== 'ready' || state.integ.status !== 'idle') return false
  const engines = state.detail.data.readings.map((r) => r.engine).filter(isDivination)
  return engines.length > 0 && engines.every((id) => state.interp[id]?.status === 'done')
}

/** 目前是否有任何一格回報 LLM 未設定。 */
export function llmUnavailable(state: State): boolean {
  const slots = [...Object.values(state.interp), state.integ]
  return slots.some((s) => s?.status === 'unavailable')
}

/** 畫面上的總整合狀態：任何一格回報沒設定 LLM，而且沒有已存檔的整合，就是 unavailable。 */
export function integrationSlot(state: State): Slot<Stage2> {
  const blocked = state.integ.status !== 'done' && llmUnavailable(state)
  return blocked ? { status: 'unavailable' } : state.integ
}
