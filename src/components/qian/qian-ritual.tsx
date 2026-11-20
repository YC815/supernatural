'use client'

import { useEffect, useReducer, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { createRng } from '@/core/rng'
import { chartFromRitual, drawLot, throwBei } from '@/engines/qian'
import type { QianChart } from '@/engines/qian'
import { cn } from '@/lib/utils'
import { BeiPair, LotStick, LotTube } from './props'
import { initialState, progressOf, reducer, STAGES } from './state'
import type { Phase, State } from './state'

export interface RitualProps<C> {
  /** 上層給的本次占卜 seed；seed 改變時，上層要用 key 重掛元件 */
  seed: string
  onComplete(result: { chart: C; ritual: { clickTimes: number[] } }): void
}

const BEI_MS = 900
const SHAKE_MS = 1500
const REDUCED_MS = 250

function buttonLabel(state: State): string {
  const { phase, pending } = state
  if (pending?.kind === 'shake') return '搖籤中…'
  if (pending) return '筊在空中…'
  if (phase === 'ask') return state.ask.length === 0 ? '擲筊請示' : '再擲一次'
  if (phase === 'draw') return state.draws.length === 0 ? '搖籤筒抽籤' : '重新抽籤'
  if (phase === 'confirm') return `擲筊確認第 ${state.lot} 籤`
  return '看籤詩'
}

function Stage({ state }: { state: State }) {
  const { phase, pending, lot, last } = state
  const beiRolling = pending !== null && pending.kind !== 'shake'
  const shown = pending && pending.kind !== 'shake' ? pending.bei : last
  const dropping = pending?.kind === 'shake' ? pending.lot : null

  return (
    <div className="flex h-44 items-center justify-center gap-8" aria-hidden>
      {phase === 'draw' && (
        <>
          <LotTube shaking={pending?.kind === 'shake'} />
          <div className="flex h-32 w-10 items-center justify-center">
            {dropping !== null && <LotStick key={dropping} lot={dropping} drop />}
          </div>
        </>
      )}
      {(phase === 'confirm' || phase === 'done') && lot !== null && <LotStick lot={lot} />}
      {phase !== 'draw' && <BeiPair value={shown} rolling={beiRolling} />}
    </div>
  )
}

function Stages({ phase }: { phase: Phase }) {
  const index = STAGES.findIndex((s) => s.phase === phase)
  return (
    <ol className="flex items-center justify-between text-sm" aria-label="儀式步驟">
      {STAGES.map((s, i) => {
        const done = phase === 'done' || i < index
        const current = i === index
        return (
          <li
            key={s.phase}
            aria-current={current ? 'step' : undefined}
            className={cn(
              'flex items-center gap-2',
              current ? 'font-medium' : 'text-muted-foreground',
            )}
          >
            <span
              className={cn(
                'flex size-6 items-center justify-center rounded-full border text-xs',
                current && 'border-primary bg-primary text-primary-foreground',
                done && 'border-primary text-primary',
              )}
            >
              {done ? '✓' : i + 1}
            </span>
            {s.name}
          </li>
        )
      })}
    </ol>
  )
}

function History({ state }: { state: State }) {
  if (state.ask.length === 0) return null
  return (
    <ul className="flex flex-col gap-1 text-sm text-muted-foreground" aria-label="擲筊紀錄">
      <li>請示：{state.ask.join('、')}</li>
      {state.draws.map((d, i) => (
        <li key={i}>
          第 {i + 1} 次抽籤：第 {d.lot} 籤，{d.confirm}
          {d.confirm === '聖筊' ? '，定籤' : '，重抽'}
        </li>
      ))}
    </ul>
  )
}

export function QianRitual({ seed, onComplete }: RitualProps<QianChart>) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const mounted = useRef(false)
  const { pending, phase } = state

  useEffect(() => {
    if (!pending) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const ms = pending.kind === 'shake' ? SHAKE_MS : BEI_MS
    const timer = setTimeout(() => dispatch({ type: 'settle' }), reduced ? REDUCED_MS : ms)
    return () => clearTimeout(timer)
  }, [pending])

  // 動畫期間按鈕 disabled 會失焦；落定後把焦點還給它，鍵盤可連續操作。
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    if (!pending) buttonRef.current?.focus()
  }, [pending, phase])

  function press() {
    const now = Date.now()
    const step = state.clickTimes.length
    const rng = createRng(`${seed}:qian:${step}:${now}`)
    if (phase === 'done') {
      const chart = chartFromRitual(state.ask, state.draws)
      return onComplete({ chart, ritual: { clickTimes: state.clickTimes } })
    }
    if (phase === 'draw') return dispatch({ type: 'draw', lot: drawLot(rng), at: now })
    dispatch({ type: 'throw', bei: throwBei(rng), at: now })
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <Stages phase={phase} />
        <Progress value={progressOf(phase)} aria-label="求籤進度" />
      </div>

      <Stage state={state} />

      <p
        role="status"
        aria-live="polite"
        className="min-h-12 text-center text-sm text-muted-foreground"
      >
        {pending ? '' : state.message}
      </p>

      <History state={state} />

      <Button
        ref={buttonRef}
        type="button"
        onClick={press}
        disabled={pending !== null}
        className="h-11 min-h-11 w-full text-base"
      >
        {buttonLabel(state)}
      </Button>
    </div>
  )
}
