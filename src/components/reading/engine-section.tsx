'use client'

import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { Reading } from '@/core/types'
import type { Stage1 } from '@/llm/schemas'
import { chartViewByEngine } from './chart-views'
import { CiteButtons } from './citations'
import { ENGINE_META, engineName } from './engines'
import { FactList } from './fact-list'
import { LlmNotice } from './llm-notice'
import type { Slot } from './state'

function SubHeading({ children }: { children: ReactNode }) {
  return <h3 className="text-sm font-medium text-muted-foreground">{children}</h3>
}

function InterpretationBody({ data }: { data: Stage1 }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-base leading-8 font-medium">{data.verdict}</p>
      <ul className="flex flex-col gap-3">
        {data.points.map((point, i) => (
          <li key={i} className="flex flex-col gap-1.5 text-sm leading-7">
            <span>{point.text}</span>
            <CiteButtons factIds={point.factIds} />
          </li>
        ))}
      </ul>
    </div>
  )
}

function Interpretation({
  slot,
  onRetry,
}: {
  slot: Slot<Stage1> | undefined
  onRetry: () => void
}) {
  const current = slot ?? { status: 'idle' as const }
  switch (current.status) {
    case 'done':
      return <InterpretationBody data={current.data} />
    case 'unavailable':
      return <LlmNotice compact />
    case 'error':
      return (
        <div role="alert" className="flex flex-col items-start gap-2 text-sm">
          <p className="text-destructive">解讀失敗：{current.message}</p>
          <Button type="button" variant="outline" className="h-10 min-h-10" onClick={onRetry}>
            重試這一套
          </Button>
        </div>
      )
    default:
      // idle 與 loading 共用同一塊預留高度，內容出現時版面不跳動。
      return (
        <div className="flex flex-col gap-2" aria-busy="true">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <p className="text-xs text-muted-foreground">解讀中…</p>
        </div>
      )
  }
}

/** 一套術數：盤面 → 原典斷語 → 白話解讀。 */
export function EngineSection({
  reading,
  slot,
  highlight,
  onRetry,
}: {
  reading: Reading
  slot: Slot<Stage1> | undefined
  highlight: string | null
  onRetry: () => void
}) {
  const meta = ENGINE_META[reading.engine]
  const ChartView = chartViewByEngine[reading.engine]
  return (
    <section
      aria-labelledby={`engine-${reading.engine}`}
      className="flex flex-col gap-6 rounded-xl border border-border p-5"
    >
      <header className="flex items-center gap-2">
        <h2 id={`engine-${reading.engine}`} className="text-xl font-semibold">
          {meta.name}
        </h2>
        <Badge variant="outline">{meta.kind === 'divination' ? '看事' : '命盤'}</Badge>
      </header>

      {ChartView && <ChartView chart={reading.chart} />}

      <div className="flex flex-col gap-4">
        <SubHeading>原典斷語</SubHeading>
        <FactList facts={reading.facts} highlight={highlight} />
      </div>

      <div className="flex flex-col gap-3 border-t border-border pt-5">
        <SubHeading>白話解讀</SubHeading>
        <div className="min-h-28">
          <Interpretation slot={slot} onRetry={onRetry} />
        </div>
      </div>
    </section>
  )
}

export function FailedSection({ engine, error }: { engine: string; error: string }) {
  return (
    <section className="flex flex-col gap-2 rounded-xl border border-destructive/40 bg-destructive/5 p-5">
      <h2 className="text-xl font-semibold">{engineName(engine)}</h2>
      <p role="alert" className="text-sm text-muted-foreground">
        這一套排盤失敗，本次占卜不含它：{error}
      </p>
    </section>
  )
}
