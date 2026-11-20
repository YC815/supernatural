'use client'

import { useEffect, useReducer, useRef } from 'react'
import { QuestionStep } from './question-step'
import { ResultStep } from './result-step'
import { initialState, reducer } from './state'
import type { Phase } from './state'
import { TossStep } from './toss-step'

const HEADING: Record<Phase, string> = {
  ask: '提問',
  toss: '擲錢起卦',
  result: '卦象',
}

export function IchingFlow() {
  const [state, dispatch] = useReducer(reducer, initialState)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const first = useRef(true)

  // 步驟切換後，焦點落在新步驟的標題（首次載入不搶焦點）。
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
        <p className="text-xs tracking-widest text-muted-foreground">易經・三錢起卦</p>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-semibold outline-none focus-visible:underline"
        >
          {HEADING[state.phase]}
        </h2>
        {state.phase !== 'ask' && (
          <p className="text-sm text-muted-foreground">
            {state.form.topic}・{state.form.timeframe}　{state.form.question}
          </p>
        )}
      </header>

      <div key={state.phase} className="step-enter">
        {state.phase === 'ask' && <QuestionStep form={state.form} dispatch={dispatch} />}
        {state.phase === 'toss' && <TossStep session={state.session} dispatch={dispatch} />}
        {state.phase === 'result' && state.result && (
          <ResultStep result={state.result} dispatch={dispatch} />
        )}
      </div>
    </main>
  )
}
