'use client'

import Link from 'next/link'
import type { DivinationDetailResponse } from '@/app/api/contracts'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { EngineCard, FailedSection } from './engine-section'
import { ENGINE_META, ENGINE_ORDER, isDivinationEngine } from './engines'
import { FollowupChat } from './followup-chat'
import { IntegrationView } from './integration-view'
import { QuestionHeader } from './question-header'
import { integrationSlot } from './state'
import type { State } from './state'
import { useDivination } from './use-divination'

function LoadingPage() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-64 w-full" />
      <p role="status" className="text-sm text-muted-foreground">
        正在把紀錄翻出來…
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

function divinationProgress(state: State, detail: DivinationDetailResponse) {
  const engines = detail.readings.filter((r) => isDivinationEngine(r.engine))
  const done = engines.filter((r) => state.interp[r.engine]?.status === 'done').length
  return { done, total: engines.length }
}

function SectionTitle({ children }: { children: string }) {
  return <h2 className="text-sm font-medium tracking-widest text-muted-foreground">{children}</h2>
}

interface CardsProps {
  state: State
  detail: DivinationDetailResponse
  kind: 'divination' | 'natal'
  retryInterpret: ReturnType<typeof useDivination>['retryInterpret']
}

function Cards({ state, detail, kind, retryInterpret }: CardsProps) {
  const ids = ENGINE_ORDER.filter((id) => ENGINE_META[id].kind === kind)
  const cards = ids.map((id) => {
    const reading = detail.readings.find((r) => r.engine === id)
    if (reading) {
      return (
        <EngineCard
          key={id}
          reading={reading}
          slot={state.interp[id]}
          onRetry={() => retryInterpret(id)}
        />
      )
    }
    const failure = detail.failures.find((f) => f.engine === id)
    return failure ? <FailedSection key={id} engine={id} error={failure.error} /> : null
  })
  if (cards.every((c) => c === null)) return null
  return (
    <section className="flex flex-col gap-4">
      <SectionTitle>{kind === 'divination' ? '各套術數怎麼說' : '你的命盤怎麼說'}</SectionTitle>
      <div className="flex flex-col gap-4">{cards}</div>
    </section>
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
  const integ = integrationSlot(state)
  const integrated = integ.status === 'done'
  const cards = { state, detail, retryInterpret }

  return (
    <>
      <div className="flex flex-col gap-8">
        <QuestionHeader detail={detail} />
        <div className="flex flex-col gap-3">
          <IntegrationView slot={integ} progress={divinationProgress(state, detail)} onRetry={retryIntegrate} />
          <FollowupChat
            divinationId={detail.id}
            initial={detail.followups.map((f) => ({ id: f.id, role: f.role, content: f.content }))}
            enabled={integrated}
            disabledReason={
              integ.status === 'unavailable' ? '還沒設定 LLM，沒辦法追問。' : '總整合出來之後就能追問。'
            }
          />
        </div>
        <Cards {...cards} kind="divination" />
        <Cards {...cards} kind="natal" />
        <Link href="/ask" className={buttonVariants({ variant: 'outline', className: 'h-11 min-h-11 text-base' })}>
          再問一件事
        </Link>
      </div>
    </>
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
