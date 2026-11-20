'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useReducer, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { newSeed } from '@/core/rng'
import { createDivination } from './api'
import { QuestionForm } from './question-form'
import { buildRequest, initialState, reducer } from './state'
import { Waiting } from './waiting'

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
        <p className="font-medium">排盤沒成功</p>
        <p className="mt-1 text-muted-foreground">{message}</p>
      </div>
      <Button type="button" className="h-11 min-h-11 text-base" onClick={onRetry}>
        再試一次
      </Button>
      <Button type="button" variant="outline" className="h-11 min-h-11 text-base" onClick={onBack}>
        回去改問題
      </Button>
    </div>
  )
}

export function AskFlow() {
  const router = useRouter()
  const [state, dispatch] = useReducer(reducer, initialState)
  const posted = useRef(0)

  // 按開始就送出；attempt 擋掉 StrictMode 的重複觸發。
  useEffect(() => {
    if (state.phase !== 'submitting' || posted.current === state.attempt) return
    posted.current = state.attempt
    createDivination(buildRequest(state))
      .then((id) => router.push(`/divinations/${id}`))
      .catch((err: unknown) =>
        dispatch({ type: 'failed', message: err instanceof Error ? err.message : '未知錯誤' }),
      )
  }, [state, router])

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-5 py-10 sm:py-16">
      <div key={state.phase} className="step-enter">
        {state.phase === 'form' && (
          <div className="flex flex-col gap-6">
            <QuestionForm
              form={state.form}
              dispatch={dispatch}
              onBegin={() => dispatch({ type: 'begin', seed: newSeed() })}
            />
            <p className="text-xs leading-6 text-muted-foreground">
              易經、梅花、塔羅、籤詩、卜卦占星一起算，再整合成一個答案。
            </p>
          </div>
        )}
        {state.phase === 'submitting' && <Waiting message="在幫你排盤，等我一下" />}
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
