'use client'

import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { Cited, Stage2 } from '@/llm/schemas'
import { CiteButtons, EngineTag } from './citations'
import { LlmNotice } from './llm-notice'
import type { Slot } from './state'

function CitedList({ title, items }: { title: string; items: Cited[] }) {
  if (items.length === 0) return null
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
      <ul className="flex flex-col gap-4">
        {items.map((item, i) => (
          <li key={i} className="flex flex-col gap-2">
            <p className="leading-8">{item.text}</p>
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
    <section aria-labelledby="integration-heading" className="flex flex-col gap-6 rounded-xl border-2 border-primary/30 p-5">
      <h2 id="integration-heading" className="text-xl font-semibold">
        總整合
      </h2>
      <div className="min-h-32">{children}</div>
    </section>
  )
}

function Waiting({ pending }: { pending: number }) {
  return (
    <div className="flex flex-col gap-2" aria-busy="true">
      <Skeleton className="h-5 w-2/3" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-4/5" />
      <p className="text-xs text-muted-foreground">
        {pending > 0 ? `等 ${pending} 套術數解讀完成後自動整合…` : '整合中…'}
      </p>
    </div>
  )
}

export function IntegrationView({
  slot,
  pending,
  onRetry,
}: {
  slot: Slot<Stage2>
  /** 還沒完成解讀的看事 engine 數量 */
  pending: number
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
        <Waiting pending={pending} />
      </Shell>
    )
  }
  const { data } = slot
  return (
    <Shell>
      <div className="flex flex-col gap-8">
        <CitedList title="共識" items={data.consensus} />
        <Conflicts items={data.conflicts} />
        <CitedList title="回答" items={data.answer} />
        <CitedList title="建議" items={data.advice} />
      </div>
    </Shell>
  )
}
