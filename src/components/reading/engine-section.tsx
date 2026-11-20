'use client'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { Reading } from '@/core/types'
import type { Stage1 } from '@/llm/schemas'
import { chartViewByEngine } from './chart-views'
import { ENGINE_META, engineName } from './engines'
import { FactList } from './fact-list'
import type { Slot } from './state'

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
        <li key={i} className="text-sm leading-7">
          {point.text}
        </li>
      ))}
    </ul>
  )
}

/** 一套術數：名稱、盤面、一句話、白話重點、原典，全部攤開。 */
export function EngineCard({
  reading,
  slot,
  onRetry,
}: {
  reading: Reading
  slot: Slot<Stage1> | undefined
  onRetry: () => void
}) {
  const meta = ENGINE_META[reading.engine]
  const ChartView = chartViewByEngine[reading.engine]
  return (
    <section aria-labelledby={`engine-${reading.engine}`} className="flex flex-col gap-4 rounded-xl border border-border p-4">
      <h3 id={`engine-${reading.engine}`} className="flex items-center gap-2 text-lg font-semibold">
        {meta.name}
        <Badge variant="outline">{meta.kind === 'divination' ? '看事' : '命盤'}</Badge>
      </h3>
      {ChartView && <ChartView chart={reading.chart} />}
      <Verdict slot={slot} />
      <Points slot={slot} onRetry={onRetry} />
      <div className="flex flex-col gap-3">
        <h4 className="text-sm text-muted-foreground">原典斷語（{reading.facts.length}）</h4>
        <FactList facts={reading.facts} />
      </div>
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
