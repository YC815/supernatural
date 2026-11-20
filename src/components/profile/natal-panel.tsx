'use client'

import Link from 'next/link'
import type { NatalReadingState } from '@/app/api/contracts'
import { renderNatalChart } from '@/components/natal-charts'
import { FactList } from '@/components/reading/fact-list'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { buttonVariants } from '@/components/ui/button'
import type { EngineId } from '@/core/types'
import type { Failure } from '@/orchestrator'
import { Interpretation } from './interpretation'
import type { InterpretState } from './use-natal'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-5">
      <h2 className="font-serif text-2xl font-semibold leading-[1.4] sm:text-3xl">{title}</h2>
      {children}
    </section>
  )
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
  const { reading } = item

  return (
    <div className="flex flex-col gap-12">
      <Section title="白話解讀">
        <Interpretation state={interpretation} onRetry={onRetry} />
      </Section>
      <Section title="盤面">
        <div className="rounded-sm bg-card p-4 sm:p-6">{renderNatalChart(engine, reading.chart)}</div>
      </Section>
      <Section title="原典斷語">
        {reading.facts.length > 0 ? (
          <FactList facts={reading.facts} />
        ) : (
          <p className="text-sm text-muted-foreground">這張盤沒有對應的原典斷語。</p>
        )}
      </Section>
    </div>
  )
}
