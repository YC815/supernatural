'use client'

import Link from 'next/link'
import { useCallback, useState } from 'react'
import type { ProfileResponse } from '@/app/api/contracts'
import { Button, buttonVariants } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { EngineId } from '@/core/types'
import { profilesApi } from './api'
import { FailedPanel, NatalPanel } from './natal-panel'
import { PageShell } from './page-shell'
import { ListSkeleton, LoadError } from './status'
import { birthMoment, birthPlace, genderLabel } from './summary'
import { useLoad } from './use-load'
import { useNatal } from './use-natal'
import type { InterpretState } from './use-natal'

const TABS: { engine: EngineId; label: string }[] = [
  { engine: 'bazi', label: '八字' },
  { engine: 'ziwei', label: '紫微斗數' },
  { engine: 'natal', label: '西洋占星' },
  { engine: 'numerology', label: '生命靈數' },
  { engine: 'name', label: '姓名學' },
]

function Summary({ profile }: { profile: ProfileResponse }) {
  return (
    <p className="text-sm text-muted-foreground tabular-nums">
      {birthMoment(profile)}・{genderLabel(profile.rawBirth.gender)}・{birthPlace(profile)}
    </p>
  )
}

/** 跨術數總覽：每套一行，只用已載入的解讀結論，不另外打 LLM。 */
function Overview({
  readings,
  interpretation,
  onPick,
}: {
  readings: { reading: { engine: string } }[]
  interpretation: (engine: string) => InterpretState
  onPick(engine: EngineId): void
}) {
  return (
    <section aria-labelledby="natal-overview-title" className="flex flex-col gap-5">
      <h2 id="natal-overview-title" className="font-serif text-2xl font-semibold leading-[1.4] sm:text-3xl">
        一眼看完
      </h2>
      <ul className="flex flex-col divide-y divide-border">
        {TABS.map((t) => {
          const has = readings.some((r) => r.reading.engine === t.engine)
          const state = interpretation(t.engine)
          return (
            <li key={t.engine} className="flex flex-col items-start gap-1 py-3 sm:flex-row sm:gap-4">
              <Button variant="link" className="w-32 shrink-0 justify-start px-0 font-serif text-xl font-semibold" onClick={() => onPick(t.engine)}>
                {t.label}
              </Button>
              <p className="reading">
                {!has && <span className="text-muted-foreground">這套沒有排出來</span>}
                {has && state.status === 'ready' && state.stage.verdict}
                {has && state.status === 'loading' && <span className="text-muted-foreground">解讀產生中…</span>}
                {has && state.status === 'error' && <span className="text-muted-foreground">解讀失敗，點左邊進去可重試</span>}
                {has && state.status === 'unconfigured' && <span className="text-muted-foreground">這套先看盤面與原典</span>}
              </p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Charts({ profileId }: { profileId: string }) {
  const { natal, reload, interpretation, retry } = useNatal(profileId)
  const [tab, setTab] = useState<EngineId>('bazi')
  if (natal.status === 'loading') return <ListSkeleton rows={4} label="載入命盤中" />
  if (natal.status === 'error') return <LoadError error={natal.error} onRetry={reload} title="載入命盤失敗" />
  const { readings, failures } = natal.data

  return (
    <div className="flex flex-col gap-12 sm:gap-16">
    <Overview readings={readings} interpretation={interpretation} onPick={setTab} />
    <Tabs value={tab} onValueChange={(v) => setTab(v as EngineId)}>
      <TabsList className="w-full overflow-x-auto" aria-label="選擇術數">
        {TABS.map((t) => (
          <TabsTrigger key={t.engine} value={t.engine} className="min-h-9">
            {t.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {TABS.map((t) => {
        const item = readings.find((r) => r.reading.engine === t.engine)
        const failure = failures.find((f) => f.engine === t.engine)
        return (
          <TabsContent key={t.engine} value={t.engine} className="pt-5">
            {item ? (
              <NatalPanel
                engine={t.engine}
                item={item}
                interpretation={interpretation(t.engine)}
                onRetry={() => retry(t.engine)}
              />
            ) : (
              <FailedPanel label={t.label} failure={failure ?? { engine: t.engine, error: '尚未排盤' }} profileId={profileId} />
            )}
          </TabsContent>
        )
      })}
    </Tabs>
    </div>
  )
}

export function NatalView({ id }: { id: string }) {
  const load = useCallback(() => profilesApi.get(id), [id])
  const { state, reload } = useLoad(load)

  return (
    <PageShell
      wide
      title={state.status === 'ready' ? state.data.name : '命盤'}
      back={{ href: '/profiles', label: '個人檔案' }}
      actions={
        <Link href={`/profiles/${id}/edit`} className={buttonVariants({ variant: 'outline' })}>
          編輯
        </Link>
      }
    >
      <div className="min-h-5">{state.status === 'ready' && <Summary profile={state.data} />}</div>
      {state.status === 'error' ? (
        <LoadError error={state.error} onRetry={reload} title="載入個人檔案失敗" />
      ) : (
        <Charts profileId={id} />
      )}
    </PageShell>
  )
}
