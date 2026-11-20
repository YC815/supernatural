'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { NatalStateResponse } from '@/app/api/contracts'
import type { LoadState } from '@/components/profile/use-load'
import type { InterpretState } from '@/components/profile/use-natal'
import { ApiError, profilesApi } from '@/components/profile/api'
import type { NatalIntegration } from '@/llm/schemas'

export type IntegrationState =
  | { status: 'waiting'; done: number; total: number }
  | { status: 'loading' }
  | { status: 'ready'; data: NatalIntegration }
  | { status: 'error'; message: string }
  | { status: 'unconfigured' }

/**
 * 等每套命盤的解讀都有結果（成功或失敗）才送總整合，避免和逐套解讀重複呼叫 LLM。
 * 解讀失敗的盤由伺服器在整合時補做。
 */
export function useIntegration(
  profileId: string,
  natal: LoadState<NatalStateResponse>,
  interpretation: (engine: string) => InterpretState,
): IntegrationState & { retry(): void } {
  const [result, setResult] = useState<IntegrationState | null>(null)
  const started = useRef<string | null>(null)

  const run = useCallback(() => {
    setResult({ status: 'loading' })
    profilesApi.integrate(profileId).then(
      (data) => setResult({ status: 'ready', data }),
      (err: unknown) =>
        setResult(
          err instanceof ApiError && err.status === 503
            ? { status: 'unconfigured' }
            : { status: 'error', message: err instanceof Error ? err.message : '整合失敗' },
        ),
    )
  }, [profileId])

  const engines = natal.status === 'ready' ? natal.data.readings.map((r) => r.reading.engine) : []
  const states = engines.map(interpretation)
  const settled = states.filter((s) => s.status !== 'loading').length
  const unconfigured = states.some((s) => s.status === 'unconfigured')
  const stored = natal.status === 'ready' ? natal.data.integration : null
  const ready = natal.status === 'ready' && !stored && !unconfigured && engines.length > 0 && settled === engines.length

  useEffect(() => {
    if (!ready || started.current === profileId) return
    started.current = profileId
    run()
  }, [ready, profileId, run])

  const state: IntegrationState =
    (stored && { status: 'ready', data: stored }) ||
    result ||
    (unconfigured ? { status: 'unconfigured' } : { status: 'waiting', done: settled, total: engines.length })
  return { ...state, retry: run }
}
