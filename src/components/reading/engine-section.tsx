'use client'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Skeleton } from '@/components/ui/skeleton'
import type { Reading } from '@/core/types'
import type { Stage1 } from '@/llm/schemas'
import { cn } from '@/lib/utils'
import { chartViewByEngine } from './chart-views'
import { CiteButtons } from './citations'
import { ENGINE_META, engineName } from './engines'
import { FactList } from './fact-list'
import type { Slot } from './state'

const trigger =
  'flex w-full cursor-pointer items-start justify-between gap-3 rounded-md text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

/** 收合時的一句話：有解讀就是 verdict，其餘是狀態。 */
function Verdict({ slot }: { slot: Slot<Stage1> | undefined }) {
  switch (slot?.status) {
    case 'done':
      return <p className="text-sm leading-7">{slot.data.verdict}</p>
    case 'unavailable':
      return <p className="text-sm text-muted-foreground">還沒設定 LLM，只有排盤與原典。</p>
    case 'error':
      return <p className="text-sm text-destructive">這一套解讀失敗了。</p>
    default:
      return <Skeleton className="h-5 w-3/4" aria-busy="true" />
  }
}

function Points({ slot, onRetry }: { slot: Slot<Stage1> | undefined; onRetry: () => void }) {
  if (slot?.status === 'error') {
    return (
      <div role="alert" className="flex flex-col items-start gap-2 text-sm">
        <p className="text-destructive">{slot.message}</p>
        <Button type="button" variant="outline" className="h-10 min-h-10" onClick={onRetry}>
          重試這一套
        </Button>
      </div>
    )
  }
  if (slot?.status !== 'done') return null
  return (
    <ul className="flex flex-col gap-3">
      {slot.data.points.map((point, i) => (
        <li key={i} className="flex flex-col gap-1.5 text-sm leading-7">
          <span>{point.text}</span>
          <CiteButtons factIds={point.factIds} />
        </li>
      ))}
    </ul>
  )
}

/** 一套術數的精簡卡片：收合只看名稱、迷你盤面、一句 verdict；展開才有白話 points 與原典。 */
export function EngineCard({
  reading,
  slot,
  highlight,
  open,
  canonOpen,
  onOpenChange,
  onCanonChange,
  onRetry,
}: {
  reading: Reading
  slot: Slot<Stage1> | undefined
  highlight: string | null
  open: boolean
  canonOpen: boolean
  onOpenChange: (open: boolean) => void
  onCanonChange: (open: boolean) => void
  onRetry: () => void
}) {
  const meta = ENGINE_META[reading.engine]
  const ChartView = chartViewByEngine[reading.engine]
  return (
    <section
      aria-labelledby={`engine-${reading.engine}`}
      className={cn(
        'flex flex-col gap-4 rounded-xl border border-border p-4',
        open && 'md:col-span-2',
      )}
    >
      <Collapsible open={open} onOpenChange={onOpenChange} className="flex flex-col gap-4">
        <CollapsibleTrigger className={trigger}>
          <span id={`engine-${reading.engine}`} className="flex items-center gap-2 text-lg font-semibold">
            {meta.name}
            <Badge variant="outline">{meta.kind === 'divination' ? '看事' : '命盤'}</Badge>
          </span>
          <span className="shrink-0 text-xs text-muted-foreground">{open ? '收合' : '展開'}</span>
        </CollapsibleTrigger>

        {ChartView && (
          <div className={cn(!open && 'max-h-48 overflow-hidden mask-b-from-60%')}>
            <ChartView chart={reading.chart} />
          </div>
        )}

        <Verdict slot={slot} />

        <CollapsibleContent keepMounted className="flex flex-col gap-5">
          <Points slot={slot} onRetry={onRetry} />
          <Collapsible open={canonOpen} onOpenChange={onCanonChange} className="flex flex-col gap-3">
            <CollapsibleTrigger className={cn(trigger, 'text-sm text-muted-foreground')}>
              <span>原典斷語（{reading.facts.length}）</span>
              <span className="text-xs">{canonOpen ? '收合' : '展開'}</span>
            </CollapsibleTrigger>
            <CollapsibleContent keepMounted>
              <FactList facts={reading.facts} highlight={highlight} />
            </CollapsibleContent>
          </Collapsible>
        </CollapsibleContent>
      </Collapsible>
    </section>
  )
}

export function FailedSection({ engine, error }: { engine: string; error: string }) {
  return (
    <section className="flex flex-col gap-2 rounded-xl border border-destructive/40 bg-destructive/5 p-4">
      <h3 className="text-lg font-semibold">{engineName(engine)}</h3>
      <p role="alert" className="text-sm text-muted-foreground">
        這一套排盤失敗，這次的占卜不含它：{error}
      </p>
    </section>
  )
}
