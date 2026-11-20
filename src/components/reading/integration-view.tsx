'use client'

import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { Cited, Stage2 } from '@/llm/schemas'
import { CiteButtons, EngineTag } from './citations'
import { LlmNotice } from './llm-notice'
import type { Slot } from './state'

function CitedList({ title, items, lead = false }: { title: string; items: Cited[]; lead?: boolean }) {
  if (items.length === 0) return null
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
      <ul className="flex flex-col gap-4">
        {items.map((item, i) => (
          <li key={i} className="flex flex-col gap-2">
            <p className={cn(lead ? 'text-xl leading-9 font-medium' : 'leading-8')}>{item.text}</p>
            <div className="flex flex-col gap-1.5">
              {item.citations.map((c, j) => (
                <div key={j} className="flex flex-wrap items-center gap-1.5">
                  <EngineTag engine={c.engine} />
                  <CiteButtons factIds={c.factIds} />
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** 矛盾攤開：每一方各說各的，並列，不在這裡調和。 */
function Conflicts({ items }: { items: Stage2['conflicts'] }) {
  if (items.length === 0) return null
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-sm font-medium text-muted-foreground">矛盾之處</h3>
      <ul className="flex flex-col gap-5">
        {items.map((conflict, i) => (
          <li key={i} className="flex flex-col gap-3 rounded-lg border border-border p-4">
            <p className="leading-8 font-medium">{conflict.text}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {conflict.sides.map((side, j) => (
                <div key={j} className="flex flex-col gap-2 rounded-md bg-muted/40 p-3">
                  <EngineTag engine={side.engine} />
                  <p className="text-sm leading-7">{side.position}</p>
                  <CiteButtons factIds={side.factIds} />
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <section
      aria-labelledby="integration-heading"
      className="flex flex-col gap-6 rounded-2xl border-2 border-primary/30 bg-card p-6 sm:p-8"
    >
      <h2 id="integration-heading" className="text-sm font-medium tracking-widest text-muted-foreground">
        總整合
      </h2>
      <div className="min-h-32">{children}</div>
    </section>
  )
}

/** 五個看事術數的進度點：解讀完成一套亮一顆。 */
function Waiting({ done, total }: { done: number; total: number }) {
  const text = done < total ? `${done} / ${total} 套看完了，全部看完會自動整合` : '都看完了，在整合成一個答案'
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <ol className="flex items-center gap-2" aria-label="看事術數的解讀進度">
        {Array.from({ length: total }, (_, i) => (
          <li
            key={i}
            aria-current={i < done ? 'step' : undefined}
            className={cn(
              'size-3 rounded-full border border-primary transition-colors',
              i < done ? 'bg-primary' : 'bg-transparent',
            )}
          />
        ))}
      </ol>
      <p className="text-sm text-muted-foreground">{text}</p>
      <Skeleton className="h-6 w-2/3" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-4/5" />
    </div>
  )
}

export function IntegrationView({
  slot,
  progress,
  onRetry,
}: {
  slot: Slot<Stage2>
  /** 看事 engine 的解讀進度 */
  progress: { done: number; total: number }
  onRetry: () => void
}) {
  if (slot.status === 'unavailable') {
    return (
      <Shell>
        <LlmNotice />
      </Shell>
    )
  }
  if (slot.status === 'error') {
    return (
      <Shell>
        <div role="alert" className="flex flex-col items-start gap-2 text-sm">
          <p className="text-destructive">整合失敗：{slot.message}</p>
          <Button type="button" variant="outline" className="h-10 min-h-10" onClick={onRetry}>
            重新整合
          </Button>
        </div>
      </Shell>
    )
  }
  if (slot.status !== 'done') {
    return (
      <Shell>
        <Waiting done={progress.done} total={progress.total} />
      </Shell>
    )
  }
  const { data } = slot
  return (
    <Shell>
      <div className="flex flex-col gap-8">
        <CitedList title="回答" items={data.answer} lead />
        <CitedList title="建議" items={data.advice} />
        <CitedList title="共識" items={data.consensus} />
        <Conflicts items={data.conflicts} />
      </div>
    </Shell>
  )
}
