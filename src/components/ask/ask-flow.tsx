'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useReducer, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { newSeed } from '@/core/rng'
import { createDivination } from './api'
import { QuestionForm } from './question-form'
import { RitualStep } from './ritual-steps'
import { buildRequest, initialState, reducer } from './state'
import type { Phase } from './state'

const FORM_HEADING = '問一件事'

function Submitting() {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-4 text-center">
      <div
        aria-hidden
        className="size-8 rounded-full border-2 border-muted border-t-primary motion-safe:animate-spin"
      />
      <p role="status" aria-live="polite" className="font-medium">
        正在排盤…
      </p>
      <p className="max-w-xs text-sm text-muted-foreground">
        程式正在起梅花易數與卜卦占星的盤，並整理五套術數的原典斷語。
      </p>
    </div>
  )
}

function SubmitError({
  message,
  onRetry,
  onBack,
}: {
  message: string
  onRetry: () => void
  onBack: () => void
}) {
  return (
    <div className="flex flex-col gap-4">
      <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm">
        <p className="font-medium">排盤失敗</p>
        <p className="mt-1 text-muted-foreground">{message}</p>
      </div>
      <p className="text-sm text-muted-foreground">儀式的結果還在，重試不會要你重做一遍。</p>
      <Button type="button" className="h-11 min-h-11 text-base" onClick={onRetry}>
        重試
      </Button>
      <Button type="button" variant="outline" className="h-11 min-h-11 text-base" onClick={onBack}>
        回到提問
      </Button>
    </div>
  )
}

export function AskFlow() {
  const router = useRouter()
  const [state, dispatch] = useReducer(reducer, initialState)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const posted = useRef(0)
  const first = useRef(true)

  // 步驟切換後，焦點落在新步驟的標題（首次載入不搶焦點）。
  const focusKey = `${state.phase}:${state.step}`
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    headingRef.current?.focus()
  }, [focusKey])

  // 三套儀式做完（或跳過）就送出；attempt 擋掉 StrictMode 的重複觸發。
  useEffect(() => {
    if (state.phase !== 'submitting' || posted.current === state.attempt) return
    posted.current = state.attempt
    createDivination(buildRequest(state))
      .then((id) => router.push(`/divinations/${id}`))
      .catch((err: unknown) =>
        dispatch({ type: 'failed', message: err instanceof Error ? err.message : '未知錯誤' }),
      )
  }, [state, router])

  const wide = state.phase === 'ritual' && state.form.spread === 'celtic-cross' && state.step === 1
  const heading: Record<Exclude<Phase, 'ritual'>, string> = {
    form: FORM_HEADING,
    submitting: '排盤中',
    error: '排盤失敗',
  }

  return (
    <main
      className={`mx-auto flex w-full flex-1 flex-col gap-8 px-5 py-10 sm:py-16 ${wide ? 'max-w-3xl' : 'max-w-xl'}`}
    >
      {state.phase !== 'ritual' && (
        <header className="flex flex-col gap-1">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-2xl font-semibold outline-none focus-visible:underline"
          >
            {heading[state.phase]}
          </h1>
        </header>
      )}

      <div key={focusKey} className="step-enter">
        {state.phase === 'form' && (
          <QuestionForm
            form={state.form}
            dispatch={dispatch}
            onBegin={() => dispatch({ type: 'begin', seed: newSeed() })}
          />
        )}
        {state.phase === 'ritual' && (
          <RitualStep
            step={state.step}
            seed={state.seed}
            spread={state.form.spread}
            headingRef={headingRef}
            onDone={(engine, entry) => dispatch({ type: 'done', engine, entry })}
          />
        )}
        {state.phase === 'submitting' && <Submitting />}
        {state.phase === 'error' && (
          <SubmitError
            message={state.error ?? ''}
            onRetry={() => dispatch({ type: 'retry' })}
            onBack={() => dispatch({ type: 'restart' })}
          />
        )}
      </div>
    </main>
  )
}
