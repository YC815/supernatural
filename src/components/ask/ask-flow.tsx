'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useLayoutEffect, useReducer, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { newSeed } from '@/core/rng'
import { createDivination } from './api'
import { QuestionForm } from './question-form'
import { buildRequest, initialState, reducer } from './state'
import { useReducedMotion, useWaitingText, Waiting } from './waiting'

const DONE_MS = 500

function SubmitError({
  message,
  question,
  onRetry,
  onBack,
}: {
  message: string
  question: string
  onRetry: () => void
  onBack: () => void
}) {
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => title.current?.focus(), [])
  return (
    <div className="flex flex-col gap-8">
      <div role="alert" className="flex flex-col gap-5">
        <h1 ref={title} tabIndex={-1} className="font-serif text-4xl sm:text-5xl font-semibold leading-[1.3] outline-none">
          排盤沒成功
        </h1>
        <p className="reading">{message}</p>
        <p className="line-clamp-2 text-sm text-muted-foreground">你問：{question}</p>
      </div>
      <div className="flex flex-col gap-3">
        <Button type="button" className="h-12 text-base" onClick={onRetry}>
          再試一次
        </Button>
        <Button type="button" variant="outline" className="h-12 text-base" onClick={onBack}>
          回去改（問題會保留）
        </Button>
      </div>
    </div>
  )
}

export function AskFlow() {
  const router = useRouter()
  const [state, dispatch] = useReducer(reducer, initialState)
  const reduced = useReducedMotion()
  const posted = useRef(0)
  const controller = useRef<AbortController | null>(null)
  const mounted = useRef(false)
  const waitingText = useWaitingText(state.phase === 'submitting', state.attempt)

  // 卸載時中止進行中的請求。StrictMode 會立刻重掛，所以延後一拍再判斷。
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      setTimeout(() => {
        if (!mounted.current) controller.current?.abort()
      }, 0)
    }
  }, [])

  // 按開始就送出；attempt 擋掉 StrictMode 的重複觸發。
  useEffect(() => {
    if (state.phase !== 'submitting' || posted.current === state.attempt) return
    posted.current = state.attempt
    const ctrl = new AbortController()
    controller.current = ctrl
    createDivination(buildRequest(state), ctrl.signal)
      .then((id) => {
        if (!ctrl.signal.aborted) dispatch({ type: 'succeeded', id })
      })
      .catch((err: unknown) => {
        if (ctrl.signal.aborted) return
        dispatch({ type: 'failed', message: err instanceof Error ? err.message : '這次沒排成功，再試一次看看。' })
      })
  }, [state])

  // Cache Components 會用 Activity 保留這頁；藏起來時若停在 done，回來會再跳一次結果頁。
  useLayoutEffect(() => {
    if (state.phase !== 'done') return
    return () => dispatch({ type: 'hidden' })
  }, [state.phase])

  // 成功後先讓人看到「好了」，減少動態時直接跳。
  useEffect(() => {
    if (state.phase !== 'done') return
    const go = () => router.push(`/divinations/${state.doneId}`)
    if (reduced) return go()
    const timer = setTimeout(go, DONE_MS)
    return () => clearTimeout(timer)
  }, [state.phase, state.doneId, reduced, router])

  const cancel = () => {
    controller.current?.abort()
    dispatch({ type: 'cancel' })
  }

  const live = state.phase === 'submitting' ? waitingText : state.phase === 'done' ? '好了' : ''
  const stepKey = state.phase === 'done' ? 'submitting' : state.phase
  const question = state.form.text.trim()

  return (
    <main id="main" className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-12 px-4 sm:px-8 py-10 sm:py-16">
      <p role="status" aria-live="polite" className="sr-only">
        {live}
      </p>
      <div key={stepKey} className="step-enter">
        {state.phase === 'form' && (
          <QuestionForm
            form={state.form}
            dispatch={dispatch}
            onBegin={() => dispatch({ type: 'begin', seed: newSeed() })}
          />
        )}
        {(state.phase === 'submitting' || state.phase === 'done') && (
          <Waiting
            question={question}
            message={waitingText}
            done={state.phase === 'done'}
            onCancel={cancel}
          />
        )}
        {state.phase === 'error' && (
          <SubmitError
            message={state.error ?? ''}
            question={question}
            onRetry={() => dispatch({ type: 'retry' })}
            onBack={() => dispatch({ type: 'restart' })}
          />
        )}
      </div>
    </main>
  )
}
