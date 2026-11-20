'use client'

import Link from 'next/link'
import { useCallback } from 'react'
import type { ProfileResponse } from '@/app/api/contracts'
import { buttonVariants } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { EngineId } from '@/core/types'
import { profilesApi } from './api'
import { FailedPanel, NatalPanel } from './natal-panel'
import { PageShell } from './page-shell'
import { ListSkeleton, LoadError } from './status'
import { birthMoment, birthPlace, genderLabel } from './summary'
import { useLoad } from './use-load'
import { useNatal } from './use-natal'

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

function Charts({ profileId }: { profileId: string }) {
  const { natal, reload, interpretation, retry } = useNatal(profileId)
  if (natal.status === 'loading') return <ListSkeleton rows={4} label="載入命盤中" />
  if (natal.status === 'error') return <LoadError error={natal.error} onRetry={reload} title="載入命盤失敗" />
  const { readings, failures } = natal.data

  return (
    <Tabs defaultValue="bazi">
      <TabsList className="h-auto w-full" aria-label="選擇術數">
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
          <TabsContent key={t.engine} value={t.engine} className="pt-4">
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
  )
}

export function NatalView({ id }: { id: string }) {
  const load = useCallback(() => profilesApi.get(id), [id])
  const { state, reload } = useLoad(load)

  return (
    <PageShell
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
