'use client'

import { useCallback, useEffect, useReducer, useRef } from 'react'
import type { EngineId } from '@/core/types'
import { ApiError, fetchDivination, integrateDivination, interpretEngine } from './api'
import { isDivinationEngine } from './engines'
import { initialState, readyToIntegrate, reducer } from './state'

const statusOf = (err: unknown) => (err instanceof ApiError ? err.status : 0)
const messageOf = (err: unknown) => (err instanceof Error ? err.message : '未知錯誤')

/**
 * 載入一次占卜，並照 design.md「算完一套就先顯示一套」：
 * 所有還沒有解讀的 engine 平行解讀；看事五套都完成後自動總整合。
 */
export function useDivination(id: string) {
  const [state, dispatch] = useReducer(reducer, initialState)
  // 已經送出過的請求，避免 StrictMode 或重新 render 時重複呼叫 LLM。
  const started = useRef(new Set<string>())

  const load = useCallback(() => {
    fetchDivination(id)
      .then((data) => dispatch({ type: 'loaded', data }))
      .catch((err: unknown) => dispatch({ type: 'load-failed', message: messageOf(err) }))
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  const interpret = useCallback(
    (engine: EngineId) => {
      started.current.add(`interp:${engine}`)
      dispatch({ type: 'interp-start', engine })
      interpretEngine(id, engine)
        .then((data) => dispatch({ type: 'interp-done', engine, data }))
        .catch((err: unknown) =>
          dispatch({ type: 'interp-failed', engine, status: statusOf(err), message: messageOf(err) }),
        )
    },
    [id],
  )

  const integrate = useCallback(() => {
    started.current.add('integ')
    dispatch({ type: 'integ-start' })
    integrateDivination(id)
      .then((data) => dispatch({ type: 'integ-done', data }))
      .catch((err: unknown) =>
        dispatch({ type: 'integ-failed', status: statusOf(err), message: messageOf(err) }),
      )
  }, [id])

  const { detail, interp } = state
  useEffect(() => {
    if (detail.status !== 'ready') return
    for (const reading of detail.data.readings) {
      const key = `interp:${reading.engine}`
      if (interp[reading.engine]?.status !== 'idle' || started.current.has(key)) continue
      interpret(reading.engine)
    }
  }, [detail, interp, interpret])

  const shouldIntegrate = readyToIntegrate(state, isDivinationEngine)
  useEffect(() => {
    if (!shouldIntegrate || started.current.has('integ')) return
    integrate()
  }, [shouldIntegrate, integrate])

  const retryInterpret = useCallback((engine: EngineId) => interpret(engine), [interpret])
  const retryIntegrate = useCallback(() => integrate(), [integrate])

  return { state, load, retryInterpret, retryIntegrate }
}
