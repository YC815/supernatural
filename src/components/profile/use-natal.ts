'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { NatalStateResponse } from '@/app/api/contracts'
import type { Stage1 } from '@/llm/schemas'
import { ApiError, profilesApi } from './api'
import { useLoad } from './use-load'

export type InterpretState =
  | { status: 'loading' }
  | { status: 'ready'; stage: Stage1 }
  | { status: 'error'; message: string }
  /** API 回 503：沒設定 LLM，降級成只看盤面與原典 */
  | { status: 'unconfigured' }

function failureState(err: unknown): InterpretState {
  if (err instanceof ApiError && err.status === 503) return { status: 'unconfigured' }
  return { status: 'error', message: err instanceof Error ? err.message : '解讀失敗' }
}

/**
 * 載入已存的命盤與解讀；沒有解讀的 engine 平行送出解讀請求，先回先顯示。
 * 解讀狀態 = 本次請求的結果（overrides）優先，否則看伺服器已存的；沒有就是「進行中」。
 */
export function useNatal(profileId: string) {
  const load = useCallback(() => profilesApi.natalState(profileId), [profileId])
  const { state: natal, reload } = useLoad<NatalStateResponse>(load)
  const [overrides, setOverrides] = useState<Record<string, InterpretState>>({})
  const alive = useRef(true)
  /** 已送出請求的 engine；擋掉 StrictMode 重跑 effect 造成的重複呼叫（每次都是一筆 LLM 費用）。 */
  const started = useRef(new Set<string>())

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  const run = useCallback(
    (engine: string) => {
      const settle = (next: InterpretState) => alive.current && setOverrides((o) => ({ ...o, [engine]: next }))
      profilesApi.interpret(profileId, engine).then(
        (stage) => settle({ status: 'ready', stage }),
        (err: unknown) => settle(failureState(err)),
      )
    },
    [profileId],
  )

  useEffect(() => {
    if (natal.status !== 'ready') return
    for (const { reading, interpretation } of natal.data.readings) {
      if (interpretation || started.current.has(reading.engine)) continue
      started.current.add(reading.engine)
      run(reading.engine)
    }
  }, [natal, run])

  const retry = useCallback(
    (engine: string) => {
      setOverrides((o) => ({ ...o, [engine]: { status: 'loading' } }))
      run(engine)
    },
    [run],
  )

  const interpretation = (engine: string): InterpretState => {
    const override = overrides[engine]
    if (override) return override
    const stored = natal.status === 'ready' && natal.data.readings.find((r) => r.reading.engine === engine)?.interpretation
    return stored ? { status: 'ready', stage: stored } : { status: 'loading' }
  }

  return { natal, reload, interpretation, retry }
}
