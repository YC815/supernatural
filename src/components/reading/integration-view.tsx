'use client'

import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { Cited, Stage2 } from '@/llm/schemas'
import { CiteMarks } from './citations'
import { engineName } from './engines'
import { LlmNotice } from './llm-notice'
import type { Slot } from './state'

function CitedList({ title, items, lead = false }: { title: string; items: Cited[]; lead?: boolean }) {
  if (items.length === 0) return null
  return (
    <section className="flex flex-col gap-5">
      <h3 className="font-serif text-xl font-semibold">{title}</h3>
      <ul className="flex flex-col gap-4">
        {items.map((item, i) => (
          <li key={i} className={cn(lead ? 'font-serif text-2xl leading-[1.6] font-semibold' : 'reading')}>
            {item.text}
            <CiteMarks factIds={item.citations.flatMap((c) => c.factIds)} />
          </li>
        ))}
      </ul>
    </section>
  )
}

function PairGlyph() {
  return (
    <svg aria-hidden viewBox="0 0 320 40" className="h-10 w-80 max-w-full">
      <line x1={50} y1={20} x2={270} y2={20} strokeWidth={1.5} strokeDasharray="2 6" className="stroke-engrave" />
      <circle cx={40} cy={20} r={7} strokeWidth={1.5} fill="none" className="stroke-foreground" />
      <circle cx={280} cy={20} r={7} strokeWidth={1.5} fill="none" className="stroke-foreground" />
    </svg>
  )
}

/** 對照：兩方並列、視覺對等，不在這裡調和。 */
function Conflicts({ items }: { items: Stage2['conflicts'] }) {
  if (items.length === 0) return null
  return (
    <section className="flex flex-col gap-5">
      <h3 className="font-serif text-xl font-semibold">對照</h3>
      <ul className="flex flex-col gap-5">
        {items.map((conflict, i) => (
          <li key={i} className="flex flex-col gap-4 rounded-sm bg-card p-4 sm:p-6">
            <PairGlyph />
            <p className="reading">{conflict.text}</p>
            <dl className="flex flex-col gap-3">
              {conflict.sides.map((side, j) => (
                <div key={j} className="flex flex-col gap-1">
                  <dt className="text-base font-medium">{engineName(side.engine)}</dt>
                  <dd className="reading">
                    {side.position}
                    <CiteMarks factIds={side.factIds} />
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <section aria-labelledby="integration-heading" className="flex flex-col gap-5">
      <h2 id="integration-heading" className="font-serif text-2xl font-semibold leading-[1.4] sm:text-3xl">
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
            className={cn(
              'flex size-6 items-center justify-center rounded-full border border-primary transition-colors',
              i < done ? 'bg-primary text-primary-foreground' : 'bg-transparent',
            )}
          >
            {i < done ? <Check aria-hidden className="size-4" /> : null}
            <span className="sr-only">{i < done ? `第 ${i + 1} 套看完了` : i === done ? `第 ${i + 1} 套正在看` : `第 ${i + 1} 套還沒看`}</span>
          </li>
        ))}
      </ol>
      <p role="status" className="text-base text-muted-foreground">{text}</p>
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
        <div role="alert" className="flex flex-col items-start gap-2">
          <p className="text-base text-destructive">總整合沒做出來，各套的解讀還在，可以再試一次。</p>
          <Button type="button" variant="outline" className="h-11 min-h-11" onClick={onRetry}>
            再整合一次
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
      <div className="flex flex-col gap-12">
        <CitedList title="回答" items={data.answer} lead />
        <CitedList title="建議" items={data.advice} />
        <CitedList title="共識" items={data.consensus} />
        <Conflicts items={data.conflicts} />
      </div>
    </Shell>
  )
}
