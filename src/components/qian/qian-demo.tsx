'use client'

import { useEffect, useReducer, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { newSeed } from '@/core/rng'
import type { Fact } from '@/core/types'
import { qian } from '@/engines/qian'
import type { QianChart } from '@/engines/qian'
import { QianResult } from './qian-result'
import { QianRitual } from './qian-ritual'

type Phase = 'intro' | 'ritual' | 'result'

interface State {
  phase: Phase
  seed: string
  result: { chart: QianChart; facts: Fact[] } | null
}

type Action = { type: 'begin'; seed: string } | { type: 'done'; chart: QianChart } | { type: 'reset' }

const HEADING: Record<Phase, string> = { intro: '求籤', ritual: '擲筊抽籤', result: '籤詩' }

const initial: State = { phase: 'intro', seed: '', result: null }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'begin':
      return { phase: 'ritual', seed: action.seed, result: null }
    case 'done': {
      const facts = qian.annotate(action.chart, { topic: '其他', timeframe: '不限' })
      return { ...state, phase: 'result', result: { chart: action.chart, facts } }
    }
    case 'reset':
      return initial
  }
}

export function QianDemo() {
  const [state, dispatch] = useReducer(reducer, initial)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const first = useRef(true)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    headingRef.current?.focus()
  }, [state.phase])

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-5 py-10 sm:py-16">
      <header className="flex flex-col gap-1">
        <p className="text-xs tracking-widest text-muted-foreground">觀音一百籤・擲筊抽籤</p>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-semibold outline-none focus-visible:underline"
        >
          {HEADING[state.phase]}
        </h2>
      </header>

      <div key={state.phase} className="step-enter">
        {state.phase === 'intro' && (
          <div className="flex flex-col gap-7">
            <ol className="flex flex-col gap-2 text-sm text-muted-foreground">
              <li>1．請示：默念問題，擲筊，得聖筊才能繼續。</li>
              <li>2．抽籤：搖籤筒，掉出一支籤。</li>
              <li>3．確認：再擲一筊，聖筊定籤，否則重抽。</li>
            </ol>
            <Button
              type="button"
              className="h-11 min-h-11 text-base"
              onClick={() => dispatch({ type: 'begin', seed: newSeed() })}
            >
              靜心，開始求籤
            </Button>
          </div>
        )}
        {state.phase === 'ritual' && (
          <QianRitual
            key={state.seed}
            seed={state.seed}
            onComplete={({ chart }) => dispatch({ type: 'done', chart })}
          />
        )}
        {state.phase === 'result' && state.result && (
          <div className="flex flex-col gap-10">
            <QianResult chart={state.result.chart} facts={state.result.facts} />
            <Button
              type="button"
              variant="outline"
              className="h-11 min-h-11 text-base"
              onClick={() => dispatch({ type: 'reset' })}
            >
              再來一次
            </Button>
          </div>
        )}
      </div>
    </main>
  )
}
