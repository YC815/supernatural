'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { DivinationDetailResponse } from '@/app/api/contracts'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { CiteProvider, buildFactIndex, useCiteValue } from './citations'
import { EngineCard, FailedSection, engineDomId } from './engine-section'
import { factDomId } from './fact-list'
import type { EngineId } from '@/core/types'
import { ENGINE_META, ENGINE_ORDER, engineName, isDivinationEngine } from './engines'
import { FollowupChat } from './followup-chat'
import { IntegrationView } from './integration-view'
import { StarChart } from './star-chart'
import { QuestionHeader } from './question-header'
import { ShareButton } from '@/components/share/share-button'
import { integrationSlot } from './state'
import type { State } from './state'
import { useDivination } from './use-divination'

function LoadingPage() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <h1 className="sr-only">占卜結果</h1>
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-64 w-full" />
      <p role="status" className="text-base text-muted-foreground">
        在翻你的紀錄，等我一下
      </p>
    </div>
  )
}

function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3">
      <h1 className="font-serif text-2xl font-semibold">讀不到這筆占卜紀錄</h1>
      <p className="text-base text-muted-foreground">{message}</p>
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

const GROUPS = [
  { kind: 'divination', title: '看事' },
  { kind: 'natal', title: '命盤' },
] as const

type Kind = (typeof GROUPS)[number]['kind']

interface Entry {
  id: EngineId
  reading?: DivinationDetailResponse['readings'][number]
  failure?: string
}

function entriesOf(detail: DivinationDetailResponse, kind: Kind): Entry[] {
  return ENGINE_ORDER.filter((id) => ENGINE_META[id].kind === kind).flatMap((id) => {
    const reading = detail.readings.find((r) => r.engine === id)
    const failure = detail.failures.find((f) => f.engine === id)
    return reading || failure ? [{ id, reading, failure: failure?.error }] : []
  })
}

/** 目錄：依看事／命盤分組，列出術數錨點，可整組展開或收合。 */
function Directory({
  groups,
  open,
  jump,
  setGroupOpen,
}: {
  groups: { kind: Kind; title: string; entries: Entry[] }[]
  open: Set<string>
  jump: (id: string) => void
  setGroupOpen: (ids: string[], value: boolean) => void
}) {
  return (
    <nav aria-label="各套術數目錄" className="flex flex-col gap-8">
      {groups.map(({ kind, title, entries }) => {
        const ids = entries.filter((e) => e.reading).map((e) => e.id)
        const allOpen = ids.length > 0 && ids.every((id) => open.has(id))
        return (
          <div key={kind} className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-2xl font-semibold leading-[1.4] sm:text-3xl">
                {title}（{entries.length} 套）
              </h2>
              <Button type="button" variant="outline" onClick={() => setGroupOpen(ids, !allOpen)}>
                {allOpen ? '全部收合' : '全部展開'}
              </Button>
            </div>
            <ul className="flex flex-wrap gap-x-5 gap-y-1">
              {entries.map(({ id }) => (
                <li key={id}>
                  <a
                    href={`#${engineDomId(id)}`}
                    onClick={(e) => {
                      e.preventDefault()
                      jump(id)
                    }}
                    className="inline-flex min-h-11 items-center text-base text-primary underline underline-offset-4"
                  >
                    {engineName(id)}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </nav>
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
  const [open, setOpen] = useState<Set<string>>(() => new Set())
  const [highlight, setHighlight] = useState<string | null>(null)
  // 等展開渲染完再捲動、移焦點；token 讓同一條引用連點也會重做。
  const [pending, setPending] = useState<{ target: string; token: number } | null>(null)

  const index = useMemo(() => buildFactIndex(detail.readings), [detail.readings])
  const groups = useMemo(
    () => GROUPS.map((g) => ({ ...g, entries: entriesOf(detail, g.kind) })).filter((g) => g.entries.length > 0),
    [detail],
  )

  const setEngineOpen = useCallback((id: string, value: boolean) => {
    setOpen((prev) => {
      const next = new Set(prev)
      if (value) next.add(id)
      else next.delete(id)
      return next
    })
  }, [])

  const setGroupOpen = useCallback((ids: string[], value: boolean) => {
    setOpen((prev) => {
      const next = new Set(prev)
      for (const id of ids) {
        if (value) next.add(id)
        else next.delete(id)
      }
      return next
    })
  }, [])

  const jump = useCallback(
    (engine: string) => {
      setEngineOpen(engine, true)
      setPending({ target: engineDomId(engine), token: Date.now() })
    },
    [setEngineOpen],
  )

  const onCite = useCallback(
    (factId: string) => {
      const ref = index.get(factId)
      if (!ref) return
      setEngineOpen(ref.engine, true)
      setHighlight(factId)
      setPending({ target: factDomId(factId), token: Date.now() })
    },
    [index, setEngineOpen],
  )

  useEffect(() => {
    if (!pending) return
    const el = document.getElementById(pending.target)
    if (!el) return
    el.scrollIntoView({ block: 'center' })
    el.focus({ preventScroll: true })
  }, [pending])

  const backToFollowup = () => {
    document.getElementById('followup')?.scrollIntoView({ block: 'start' })
    const input = document.getElementById('followup-input') as HTMLTextAreaElement | null
    if (input && !input.disabled) input.focus({ preventScroll: true })
    else document.getElementById('followup-heading')?.focus({ preventScroll: true })
  }

  const cite = useCiteValue(index, onCite)

  return (
    <CiteProvider value={cite}>
      <div className="flex flex-col gap-12 sm:gap-16">
        <QuestionHeader
          detail={detail}
          action={
            // 重新整合時 status 會先變 loading，換 key 讓舊的分享圖一起丟掉
            <ShareButton key={integ.status} detail={detail} stage2={integ.status === 'done' ? integ.data : null} />
          }
        />
        <div className="grid gap-12 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-16">
          {/* DOM 先答案後星圖，讓鍵盤與螢幕報讀先讀到答案；桌面版才把星圖排到左欄。 */}
          <div className="lg:order-2">
            <IntegrationView slot={integ} progress={divinationProgress(state, detail)} onRetry={retryIntegrate} />
          </div>
          <div className="lg:order-1">
            <StarChart
              engines={detail.readings.map((r) => r.engine)}
              stage2={integ.status === 'done' ? integ.data : null}
              onSelect={jump}
            />
          </div>
        </div>
        <FollowupChat
          divinationId={detail.id}
          initial={detail.followups.map((f) => ({ id: f.id, role: f.role, content: f.content }))}
          enabled={integrated}
          disabledReason={integ.status === 'unavailable' ? '這次沒辦法追問。' : '總整合出來之後就能追問。'}
        />
        <Directory groups={groups} open={open} jump={jump} setGroupOpen={setGroupOpen} />
        {groups.map(({ kind, title, entries }) => (
          <section key={kind} aria-label={`${title}的各套解讀`} className="flex flex-col divide-y divide-border">
            {entries.map(({ id, reading, failure }) =>
              reading ? (
                <EngineCard
                  key={id}
                  reading={reading}
                  slot={state.interp[id]}
                  open={open.has(id)}
                  onOpenChange={(v) => setEngineOpen(id, v)}
                  onRetry={() => retryInterpret(id)}
                  highlight={highlight}
                />
              ) : (
                <FailedSection key={id} engine={id} error={failure ?? ''} />
              ),
            )}
          </section>
        ))}
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="button" variant="outline" className="h-11 min-h-11 text-base" onClick={backToFollowup}>
            回到追問
          </Button>
          <Link href="/ask" className={buttonVariants({ variant: 'outline', className: 'h-11 min-h-11 text-base' })}>
            再問一件事
          </Link>
        </div>
      </div>
    </CiteProvider>
  )
}

export function DivinationView({ id }: { id: string }) {
  const { state, load, retryInterpret, retryIntegrate } = useDivination(id)
  const { detail } = state
  return (
    <main id="main" className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-10 sm:px-8 sm:py-14">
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
