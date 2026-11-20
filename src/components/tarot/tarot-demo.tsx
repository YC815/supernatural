'use client'

import { useEffect, useReducer, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { newSeed } from '@/core/rng'
import type { Fact } from '@/core/types'
import { tarot } from '@/engines/tarot'
import type { SpreadId, TarotChart } from '@/engines/tarot'
import { TarotResult } from './tarot-result'
import { TarotRitual } from './tarot-ritual'

type Phase = 'choose' | 'ritual' | 'result'

interface State {
  phase: Phase
  spread: SpreadId
  seed: string
  result: { chart: TarotChart; facts: Fact[] } | null
}

type Action =
  | { type: 'spread'; spread: SpreadId }
  | { type: 'begin'; seed: string }
  | { type: 'done'; chart: TarotChart }
  | { type: 'reset' }

const SPREADS: { id: SpreadId; name: string; hint: string }[] = [
  { id: 'three', name: '三張牌陣', hint: '過去、現在、未來。' },
  { id: 'celtic-cross', name: '凱爾特十字', hint: '十張牌，Waite 原書的完整牌陣。' },
]

const HEADING: Record<Phase, string> = { choose: '選牌陣', ritual: '抽牌', result: '牌面' }

const initial: State = { phase: 'choose', spread: 'three', seed: '', result: null }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'spread':
      return { ...state, spread: action.spread }
    case 'begin':
      return { ...state, phase: 'ritual', seed: action.seed, result: null }
    case 'done': {
      const facts = tarot.annotate(action.chart, { topic: '其他', timeframe: '不限' })
      return { ...state, phase: 'result', result: { chart: action.chart, facts } }
    }
    case 'reset':
      return { ...initial, spread: state.spread }
  }
}

export function TarotDemo() {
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

  const wide = state.spread === 'celtic-cross'

  return (
    <main
      className={`mx-auto flex w-full flex-1 flex-col gap-8 px-5 py-10 sm:py-16 ${wide ? 'max-w-3xl' : 'max-w-xl'}`}
    >
      <header className="flex flex-col gap-1">
        <p className="text-xs tracking-widest text-muted-foreground">塔羅・逐張抽牌</p>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-semibold outline-none focus-visible:underline"
        >
          {HEADING[state.phase]}
        </h2>
      </header>

      <div key={state.phase} className="step-enter">
        {state.phase === 'choose' && (
          <div className="flex flex-col gap-7">
            <p className="text-sm text-muted-foreground">
              心裡默念問題，再選牌陣。牌已洗好，你點哪一張，就是哪一張。
            </p>
            <ToggleGroup
              aria-label="牌陣"
              variant="outline"
              spacing={2}
              className="flex-wrap"
              value={[state.spread]}
              onValueChange={(next) => next[0] && dispatch({ type: 'spread', spread: next[0] as SpreadId })}
            >
              {SPREADS.map((s) => (
                <ToggleGroupItem key={s.id} value={s.id} className="h-11 min-w-28 px-4 text-base">
                  {s.name}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <p className="text-sm text-muted-foreground">
              {SPREADS.find((s) => s.id === state.spread)?.hint}
            </p>
            <Button
              type="button"
              className="h-11 min-h-11 text-base"
              onClick={() => dispatch({ type: 'begin', seed: newSeed() })}
            >
              靜心，開始抽牌
            </Button>
          </div>
        )}
        {state.phase === 'ritual' && (
          <TarotRitual
            key={state.seed}
            seed={state.seed}
            spread={state.spread}
            onComplete={({ chart }) => dispatch({ type: 'done', chart })}
          />
        )}
        {state.phase === 'result' && state.result && (
          <div className="flex flex-col gap-10">
            <TarotResult chart={state.result.chart} facts={state.result.facts} />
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
