'use client'

import { useEffect, useReducer, useRef } from 'react'
import type { RitualProps } from '@/components/ritual'
import type { IchingChart } from '@/engines/iching'
import { initialState, reducer } from './state'
import { TossStep } from './toss-step'

/** 符合儀式契約的三錢起卦：重用 TossStep 與 reducer，擲滿六爻並按「看卦象」後回報。 */
export function IchingRitual({ seed, onComplete }: RitualProps<IchingChart>) {
  const [state, dispatch] = useReducer(reducer, seed, (s) =>
    reducer(initialState, { type: 'begin', seed: s }),
  )
  const reported = useRef(false)

  const result = state.result
  const clickTimes = state.session.clickTimes
  useEffect(() => {
    if (!result || reported.current) return
    reported.current = true
    onComplete({ chart: result.chart, ritual: { clickTimes } })
  }, [result, clickTimes, onComplete])

  return <TossStep session={state.session} dispatch={dispatch} />
}
