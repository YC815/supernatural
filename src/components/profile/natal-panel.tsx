'use client'

import Link from 'next/link'
import { useState } from 'react'
import type { NatalReadingState } from '@/app/api/contracts'
import { renderNatalChart } from '@/components/natal-charts'
import { FactList, factDomId } from '@/components/reading/fact-list'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { buttonVariants } from '@/components/ui/button'
import type { EngineId } from '@/core/types'
import type { Failure } from '@/orchestrator'
import { Interpretation } from './interpretation'
import type { InterpretState } from './use-natal'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="border-b border-border pb-2 text-base font-semibold">{title}</h2>
      {children}
    </section>
  )
}

/** 捲到原典並聚焦，讓鍵盤與螢幕閱讀器使用者也到得了。 */
function revealFact(id: string) {
  const el = document.getElementById(factDomId(id))
  if (!el) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' })
  el.tabIndex = -1
  el.focus({ preventScroll: true })
}

export function FailedPanel({ label, failure, profileId }: { label: string; failure: Failure; profileId: string }) {
  return (
    <Alert role="status">
      <AlertTitle>{label}沒有排出來</AlertTitle>
      <AlertDescription>
        <p>{failure.error}</p>
        <Link href={`/profiles/${profileId}/edit`} className={buttonVariants({ variant: 'outline', size: 'sm' }) + ' mt-2'}>
          編輯出生資料
        </Link>
      </AlertDescription>
    </Alert>
  )
}

export function NatalPanel({
  engine,
  item,
  interpretation,
  onRetry,
}: {
  engine: EngineId
  item: NatalReadingState
  interpretation: InterpretState
  onRetry(): void
}) {
  const [highlight, setHighlight] = useState<string | null>(null)
  const { reading } = item

  function cite(id: string) {
    setHighlight(id)
    revealFact(id)
  }

  return (
    <div className="flex flex-col gap-10">
      <Section title="盤面">{renderNatalChart(engine, reading.chart)}</Section>
      <Section title="原典斷語">
        {reading.facts.length > 0 ? (
          <FactList facts={reading.facts} highlight={highlight} />
        ) : (
          <p className="text-sm text-muted-foreground">這張盤沒有對應的原典斷語。</p>
        )}
      </Section>
      <Section title="白話解讀">
        <Interpretation state={interpretation} facts={reading.facts} onCite={cite} onRetry={onRetry} />
      </Section>
    </div>
  )
}
