'use client'

import Link from 'next/link'
import { useCallback, useMemo, useState } from 'react'
import type { DivinationDetailResponse } from '@/app/api/contracts'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { Fact } from '@/core/types'
import { CiteProvider } from './citations'
import { EngineSection, FailedSection } from './engine-section'
import { ENGINE_ORDER, isDivinationEngine } from './engines'
import { factDomId } from './fact-list'
import { FollowupChat } from './followup-chat'
import { IntegrationView } from './integration-view'
import { QuestionHeader } from './question-header'
import { integrationSlot, llmUnavailable } from './state'
import type { State } from './state'
import { useDivination } from './use-divination'

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function factIndex(detail: DivinationDetailResponse): Map<string, Fact> {
  return new Map(detail.readings.flatMap((r) => r.facts.map((f) => [f.id, f] as const)))
}

function LoadingPage() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-64 w-full" />
      <p role="status" className="text-sm text-muted-foreground">
        讀取占卜紀錄…
      </p>
    </div>
  )
}

function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3">
      <p className="font-medium">讀不到這筆占卜紀錄</p>
      <p className="text-sm text-muted-foreground">{message}</p>
      <div className="flex gap-2">
        <Button type="button" onClick={onRetry} className="h-11 min-h-11">
          重試
        </Button>
        <Link href="/history" className={buttonVariants({ variant: 'outline', className: 'h-11 min-h-11' })}>
          回到紀錄
        </Link>
      </div>
    </div>
  )
}

/** 解讀進度：給螢幕報讀器與一般使用者的簡短狀態。 */
function progressText(state: State, detail: DivinationDetailResponse): string {
  const total = detail.readings.length
  const done = detail.readings.filter((r) => state.interp[r.engine]?.status === 'done').length
  if (llmUnavailable(state)) return '尚未設定 LLM，只顯示排盤與原典。'
  return done === total ? `${total} 套解讀已全部完成。` : `已完成 ${done}／${total} 套解讀。`
}

function pendingDivination(state: State, detail: DivinationDetailResponse): number {
  return detail.readings.filter(
    (r) => isDivinationEngine(r.engine) && state.interp[r.engine]?.status !== 'done',
  ).length
}

function Sections({
  state,
  detail,
  highlight,
  retryInterpret,
}: {
  state: State
  detail: DivinationDetailResponse
  highlight: string | null
  retryInterpret: ReturnType<typeof useDivination>['retryInterpret']
}) {
  return (
    <>
      {ENGINE_ORDER.map((id) => {
        const reading = detail.readings.find((r) => r.engine === id)
        if (reading) {
          return (
            <EngineSection
              key={id}
              reading={reading}
              slot={state.interp[id]}
              highlight={highlight}
              onRetry={() => retryInterpret(id)}
            />
          )
        }
        const failure = detail.failures.find((f) => f.engine === id)
        return failure ? <FailedSection key={id} engine={id} error={failure.error} /> : null
      })}
    </>
  )
}

function Ready({
  state,
  detail,
  retryInterpret,
  retryIntegrate,
}: {
  state: State
  detail: DivinationDetailResponse
  retryInterpret: ReturnType<typeof useDivination>['retryInterpret']
  retryIntegrate: () => void
}) {
  const [highlight, setHighlight] = useState<string | null>(null)
  const [announce, setAnnounce] = useState('')
  const facts = useMemo(() => factIndex(detail), [detail])

  const cite = useCallback(
    (factId: string) => {
      const el = document.getElementById(factDomId(factId))
      if (!el) return
      setHighlight(factId)
      setAnnounce(`已跳到原典：${facts.get(factId)?.source ?? factId}`)
      el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' })
    },
    [facts],
  )
  const ctx = useMemo(() => ({ facts, cite }), [facts, cite])
  const integ = integrationSlot(state)
  const integrated = integ.status === 'done'

  return (
    <CiteProvider value={ctx}>
      <div className="flex flex-col gap-8">
        <QuestionHeader detail={detail} />
        <p role="status" aria-live="polite" className="min-h-5 text-sm text-muted-foreground">
          {progressText(state, detail)}
        </p>
        <Sections state={state} detail={detail} highlight={highlight} retryInterpret={retryInterpret} />
        <IntegrationView
          slot={integ}
          pending={pendingDivination(state, detail)}
          onRetry={retryIntegrate}
        />
        <FollowupChat
          divinationId={detail.id}
          initial={detail.followups.map((f) => ({ id: f.id, role: f.role, content: f.content }))}
          enabled={integrated}
          disabledReason={
            integ.status === 'unavailable'
              ? '尚未設定 LLM，無法追問。'
              : '總整合完成後才能追問。'
          }
        />
        <p className="sr-only" role="status" aria-live="polite">
          {announce}
        </p>
        <Link href="/ask" className={buttonVariants({ variant: 'outline', className: 'h-11 min-h-11 text-base' })}>
          再問一件事
        </Link>
      </div>
    </CiteProvider>
  )
}

export function DivinationView({ id }: { id: string }) {
  const { state, load, retryInterpret, retryIntegrate } = useDivination(id)
  const { detail } = state
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-5 py-10 sm:py-14">
      {detail.status === 'loading' && <LoadingPage />}
      {detail.status === 'error' && <LoadError message={detail.message} onRetry={load} />}
      {detail.status === 'ready' && (
        <Ready
          state={state}
          detail={detail.data}
          retryInterpret={retryInterpret}
          retryIntegrate={retryIntegrate}
        />
      )}
    </main>
  )
}
