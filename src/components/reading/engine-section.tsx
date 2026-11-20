'use client'

import { ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import type { Reading } from '@/core/types'
import type { Stage1 } from '@/llm/schemas'
import { chartViewByEngine } from './chart-views'
import { CiteMarks } from './citations'
import { engineMeta, engineName } from './engines'
import { FactList } from './fact-list'
import type { Slot } from './state'

export const engineDomId = (engine: string) => `engine-${engine}`

/** 標頭那一句話：有解讀就是 verdict，其餘是狀態。放在按鈕裡，所以只用 span。 */
function Verdict({ slot }: { slot: Slot<Stage1> | undefined }) {
  switch (slot?.status) {
    case 'done':
      return <span className="reading block text-muted-foreground">{slot.data.verdict}</span>
    case 'unavailable':
      return <span className="block text-base text-muted-foreground">這次沒做白話解讀，點開看盤面和原典。</span>
    case 'error':
      return <span className="block text-base text-destructive">這一套的白話解讀沒做出來，點開可以重試。</span>
    default:
      return <span className="block text-base text-muted-foreground">正在解讀…</span>
  }
}

function Points({ slot, onRetry }: { slot: Slot<Stage1> | undefined; onRetry: () => void }) {
  if (slot?.status === 'error') {
    return (
      <div role="alert" className="flex flex-col items-start gap-2">
        <p className="text-base text-destructive">這一套的白話解讀沒做出來。</p>
        <Button type="button" variant="outline" className="h-11 min-h-11" onClick={onRetry}>
          再試一次
        </Button>
      </div>
    )
  }
  if (slot?.status !== 'done') return null
  return (
    <ul className="flex flex-col gap-4">
      {slot.data.points.map((point, i) => (
        <li key={i} className="reading">
          {point.text}
          <CiteMarks factIds={point.factIds} />
        </li>
      ))}
    </ul>
  )
}

/** 一套術數：預設收合，標頭是術數名＋一句話；展開才渲染盤面、白話重點、原典。 */
export function EngineCard({
  reading,
  slot,
  open,
  onOpenChange,
  onRetry,
  highlight,
}: {
  reading: Reading
  slot: Slot<Stage1> | undefined
  open: boolean
  onOpenChange: (open: boolean) => void
  onRetry: () => void
  highlight?: string | null
}) {
  const meta = engineMeta(reading.engine)
  const ChartView = chartViewByEngine[reading.engine]
  const headingId = engineDomId(reading.engine)
  return (
    <Collapsible open={open} onOpenChange={onOpenChange} render={<section aria-labelledby={headingId} className="scroll-mt-6 py-6" />}>
      <h3 id={headingId} tabIndex={-1} className="font-serif text-xl font-semibold outline-none">
        <CollapsibleTrigger className="group flex w-full cursor-pointer items-start justify-between gap-4 rounded-sm text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
          <span className="flex flex-col gap-2">
            <span>{meta.name}</span>
            <span className="font-sans text-base font-normal">
              <Verdict slot={slot} />
            </span>
          </span>
          <ChevronDown aria-hidden className="mt-1.5 size-5 shrink-0 text-muted-foreground transition-transform group-aria-expanded:rotate-180 group-data-[panel-open]:rotate-180" />
        </CollapsibleTrigger>
      </h3>
      {open && (
        <CollapsibleContent className="flex flex-col gap-6 pt-6">
          {ChartView && (
            <div className="rounded-sm bg-card p-4 sm:p-6">
              <ChartView chart={reading.chart} />
            </div>
          )}
          <Points slot={slot} onRetry={onRetry} />
          <div className="flex flex-col gap-4">
            <h4 className="text-base font-medium text-muted-foreground">原典斷語（{reading.facts.length}）</h4>
            <FactList facts={reading.facts} highlight={highlight} />
          </div>
        </CollapsibleContent>
      )}
    </Collapsible>
  )
}

export function FailedSection({ engine, error }: { engine: string; error: string }) {
  return (
    <section id={engineDomId(engine)} tabIndex={-1} className="flex flex-col gap-2 py-6 outline-none">
      <h3 className="font-serif text-xl font-semibold">{engineName(engine)}</h3>
      <p role="alert" className="text-base text-muted-foreground">
        這一套排不出來，這次的占卜不含它。
        {process.env.NODE_ENV === 'development' && <span className="block text-sm">{error}</span>}
      </p>
    </section>
  )
}
