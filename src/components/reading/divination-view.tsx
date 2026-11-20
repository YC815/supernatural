'use client'

import Link from 'next/link'
import { useCallback, useMemo, useState } from 'react'
import type { DivinationDetailResponse } from '@/app/api/contracts'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { Fact } from '@/core/types'
import { CiteProvider } from './citations'
import { EngineCard, FailedSection } from './engine-section'
import { ENGINE_META, ENGINE_ORDER, isDivinationEngine } from './engines'
import { canonKey, engineOfFact, expandForCite, withOpen } from './expand'
import type { Expanded } from './expand'
import { factDomId } from './fact-list'
import { FollowupChat } from './followup-chat'
import { IntegrationView } from './integration-view'
import { QuestionHeader } from './question-header'
import { integrationSlot } from './state'
import type { State } from './state'
import { useDivination } from './use-divination'

/** 展開動畫結束前，目標還沒到定位。 */
const CITE_SCROLL_DELAY_MS = 250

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
  highlight: string | null
  expanded: Expanded
  setOpen: (key: string, open: boolean) => void
  retryInterpret: ReturnType<typeof useDivination>['retryInterpret']
}

function Cards({ state, detail, kind, highlight, expanded, setOpen, retryInterpret }: CardsProps) {
  const ids = ENGINE_ORDER.filter((id) => ENGINE_META[id].kind === kind)
  const cards = ids.map((id) => {
    const reading = detail.readings.find((r) => r.engine === id)
    if (reading) {
      return (
        <EngineCard
          key={id}
          reading={reading}
          slot={state.interp[id]}
          highlight={highlight}
          open={expanded.has(id)}
          canonOpen={expanded.has(canonKey(id))}
          onOpenChange={(open) => setOpen(id, open)}
          onCanonChange={(open) => setOpen(canonKey(id), open)}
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
      <div className="grid items-start gap-4 md:grid-cols-2">{cards}</div>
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
  const [highlight, setHighlight] = useState<string | null>(null)
  const [announce, setAnnounce] = useState('')
  const [expanded, setExpanded] = useState<Expanded>(new Set())
  const facts = useMemo(() => factIndex(detail), [detail])
  const readings = detail.readings

  const setOpen = useCallback(
    (key: string, open: boolean) => setExpanded((cur) => withOpen(cur, key, open)),
    [],
  )

  // 點引用：先展開對應卡片與原典層，等版面長出來再捲動高亮。
  const cite = useCallback(
    (factId: string) => {
      const engine = engineOfFact(readings, factId)
      if (!engine) return
      const wasOpen = expanded.has(engine) && expanded.has(canonKey(engine))
      setExpanded((cur) => expandForCite(cur, engine))
      setHighlight(factId)
      setAnnounce(`已跳到原典：${facts.get(factId)?.source ?? factId}`)
      setTimeout(
        () =>
          document.getElementById(factDomId(factId))?.scrollIntoView({
            behavior: prefersReducedMotion() ? 'auto' : 'smooth',
            block: 'center',
          }),
        wasOpen ? 0 : CITE_SCROLL_DELAY_MS,
      )
    },
    [readings, expanded, facts],
  )
  const ctx = useMemo(() => ({ facts, cite }), [facts, cite])
  const integ = integrationSlot(state)
  const integrated = integ.status === 'done'
  const cards = { state, detail, highlight, expanded, setOpen, retryInterpret }

  return (
    <CiteProvider value={ctx}>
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
        <p className="sr-only" role="status" aria-live="polite">
          {announce}
        </p>
        <Link href="/" className={buttonVariants({ variant: 'outline', className: 'h-11 min-h-11 text-base' })}>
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
