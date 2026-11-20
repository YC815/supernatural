'use client'

import Link from 'next/link'
import { useCallback, useState } from 'react'
import type { ProfileListResponse, ProfileResponse } from '@/app/api/contracts'
import { loadLastProfile, pickProfileId, saveLastProfile } from '@/components/ask/profile-pref'
import { profilesApi } from '@/components/profile/api'
import { ListSkeleton, LoadError } from '@/components/profile/status'
import { birthMoment, birthPlace } from '@/components/profile/summary'
import { useLoad } from '@/components/profile/use-load'
import { useNatal, type InterpretState } from '@/components/profile/use-natal'
import { engineName } from '@/components/reading/engines'
import { LlmNotice } from '@/components/reading/llm-notice'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { Cited, NatalIntegration } from '@/llm/schemas'
import { cn } from '@/lib/utils'
import { useIntegration, type IntegrationState } from './use-integration'
import { EmptyState } from './empty-state'
import { PersonaButton } from '@/components/share/share-button'

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-5">
      <h2 className="font-serif text-2xl sm:text-3xl font-semibold leading-[1.4]">{title}</h2>
      {children}
    </section>
  )
}

function Paragraphs({ items, lead = false }: { items: Cited[]; lead?: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      {items.map((item, i) => (
        <p key={i} className={cn('reading', lead && 'font-serif text-2xl font-semibold leading-[1.7]')}>
          {item.text}
        </p>
      ))}
    </div>
  )
}

function Portrait({ data }: { data: NatalIntegration }) {
  return (
    <div className="flex flex-col gap-12 sm:gap-16">
      <Paragraphs items={data.portrait} lead />
      {data.topics.map((t, i) => (
        <Block key={i} title={t.topic}>
          <p className="reading">{t.text}</p>
        </Block>
      ))}
      {data.consensus.length > 0 && (
        <Block title="幾套命盤都這樣說">
          <Paragraphs items={data.consensus} />
        </Block>
      )}
      {data.conflicts.length > 0 && (
        <Block title="說法不一樣的地方">
          <div className="flex flex-col divide-y divide-border">
            {data.conflicts.map((c, i) => (
              <div key={i} className="flex flex-col gap-3 py-5">
                <p className="reading font-medium">{c.text}</p>
                {c.sides.map((side, j) => (
                  <p key={j} className="text-base leading-7">
                    <span className="font-medium">{engineName(side.engine)}：</span>
                    {side.position}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </Block>
      )}
      {data.advice.length > 0 && (
        <Block title="可以試試">
          <ul className="reading flex list-disc flex-col gap-2 pl-5">
            {data.advice.map((a, i) => (
              <li key={i}>{a.text}</li>
            ))}
          </ul>
        </Block>
      )}
    </div>
  )
}

function IntegrationPanel({ state }: { state: IntegrationState & { retry(): void } }) {
  switch (state.status) {
    case 'ready':
      return <Portrait data={state.data} />
    case 'unconfigured':
      return <LlmNotice />
    case 'error':
      return (
        <div role="alert" className="flex flex-col items-start gap-2 text-base">
          <p className="text-destructive">這次沒整理成功，再試一次？</p>
          <Button type="button" variant="outline" onClick={state.retry}>
            再試一次
          </Button>
        </div>
      )
    default: {
      const text =
        state.status === 'waiting' && state.done < state.total
          ? `還在看你的命盤，快好了（${state.done}/${state.total}）`
          : '都看完了，正在合起來講你是怎樣的人…'
      return (
        <div className="flex flex-col gap-3" aria-busy="true">
          <p role="status" className="text-sm text-muted-foreground">
            {text}
          </p>
          <Skeleton className="h-7 w-5/6" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      )
    }
  }
}

function EngineSummary({ engine, state, profileId }: { engine: string; state: InterpretState; profileId: string }) {
  return (
    <div className="flex flex-col gap-2 py-5">
      <h3 className="font-serif text-xl font-semibold">{engineName(engine)}</h3>
      {state.status === 'ready' && (
        <>
          <p className="reading text-muted-foreground">{state.stage.verdict}</p>
          <ul className="flex flex-col gap-2">
            {state.stage.points.map((p, i) => (
              <li key={i} className="text-base leading-7">
                {p.text}
              </li>
            ))}
          </ul>
        </>
      )}
      {state.status === 'loading' && <Skeleton className="h-5 w-3/4" />}
      {state.status === 'error' && <p className="text-sm text-destructive">{state.message}</p>}
      {state.status === 'unconfigured' && <p className="text-sm text-muted-foreground">還沒設定好，只有排盤。</p>}
      <Link
        href={`/profiles/${profileId}`}
        className="w-fit text-sm text-muted-foreground underline-offset-4 hover:underline"
      >
        看完整命盤 →
      </Link>
    </div>
  )
}

function Me({ profile }: { profile: ProfileResponse }) {
  const { natal, reload, interpretation } = useNatal(profile.id)
  const integration = useIntegration(profile.id, natal, interpretation)

  return (
    <div className="flex flex-col gap-12 sm:gap-16">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-3">
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold leading-[1.3]">{profile.name}，這是你</h1>
          <p className="text-sm text-muted-foreground tabular-nums">
            {birthMoment(profile)}・{birthPlace(profile)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <PersonaButton
            // 整體解析重算時換 key，舊的人物卡一起丟掉
            key={integration.status}
            profile={profile}
            engines={natal.status === 'ready' ? natal.data.readings.map((r) => r.reading.engine) : []}
            integration={integration.status === 'ready' ? integration.data : null}
          />
          <Link href="/ask" className={buttonVariants({ className: 'h-11 min-h-11' })}>
            問一件事
          </Link>
        </div>
      </header>

      {natal.status === 'loading' && <ListSkeleton rows={3} label="正在排你的命盤" />}
      {natal.status === 'error' && <LoadError error={natal.error} onRetry={reload} title="載入命盤失敗" />}
      {natal.status === 'ready' && (
        <>
          <section aria-label="整體解析" className="flex flex-col gap-5">
            <IntegrationPanel state={integration} />
          </section>

          <Block title="每一套命盤各自怎麼說">
            <div className="flex flex-col divide-y divide-border">
              {natal.data.readings.map(({ reading }) => (
                <EngineSummary
                  key={reading.engine}
                  engine={reading.engine}
                  state={interpretation(reading.engine)}
                  profileId={profile.id}
                />
              ))}
              {natal.data.failures.map((f) => (
                <div key={f.engine} className="flex flex-col gap-2 py-5">
                  <h3 className="font-serif text-xl font-semibold">{engineName(f.engine)}</h3>
                  <p className="text-sm text-muted-foreground">這套這次沒排出來：{f.error}</p>
                  <Link
                    href={`/profiles/${profile.id}/edit`}
                    className="w-fit text-sm text-muted-foreground underline-offset-4 hover:underline"
                  >
                    補資料 →
                  </Link>
                </div>
              ))}
            </div>
          </Block>
        </>
      )}
    </div>
  )
}

function Picker({ profiles, onPick }: { profiles: ProfileListResponse; onPick(id: string): void }) {
  return (
    <div className="flex max-w-2xl flex-col gap-5">
      <h1 className="font-serif text-4xl sm:text-5xl font-semibold leading-[1.3]">要看誰的命盤？</h1>
      <p className="reading text-muted-foreground">選一位，看這個人的整體解析。</p>
      <div className="flex flex-col gap-3">
        {profiles.map((p) => (
          <Button key={p.id} variant="outline" className="h-12 justify-start text-base" onClick={() => onPick(p.id)}>
            {p.name}
          </Button>
        ))}
      </div>
      <Link href="/ask" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
        或直接問一件事 →
      </Link>
    </div>
  )
}

/** 首頁「我」：自動帶上次看的人，把所有命盤合成一份整體解析。 */
export function MeView() {
  const { state, reload } = useLoad(profilesApi.list)
  const [choice, setChoice] = useState<string | null>(null)

  const pick = useCallback((id: string) => {
    saveLastProfile(id)
    setChoice(id)
  }, [])

  const profiles = state.status === 'ready' ? state.data : []
  // 沒手動選過就自動帶：只有一份選它，多份選上次看的；'' 代表要使用者挑。
  const picked = choice ?? (state.status === 'ready' ? pickProfileId(profiles.map((p) => p.id), loadLastProfile()) : null)
  const profile = profiles.find((p) => p.id === picked)

  return (
    <main id="main" className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-12 sm:gap-16 px-4 sm:px-8 py-10 sm:py-16">
      {state.status === 'loading' && <ListSkeleton rows={3} label="載入中" />}
      {state.status === 'error' && <LoadError error={state.error} onRetry={reload} />}
      {state.status === 'ready' && profiles.length === 0 && (
        <EmptyState
          heading={<h1 className="font-serif text-4xl sm:text-5xl font-semibold leading-[1.3]">先認識你</h1>}
          description="填一次出生資料，就能看到一份講你是怎樣的人的解析；不填也能直接問事。"
        >
          <Link href="/ask" className={buttonVariants({ variant: 'outline', className: 'h-12 min-h-12 text-base' })}>
            問一件事
          </Link>
          <Link href="/profiles/new" className={buttonVariants({ className: 'h-12 min-h-12 text-base' })}>
            建立我的命盤
          </Link>
        </EmptyState>
      )}
      {state.status === 'ready' && profiles.length > 0 && picked === '' && <Picker profiles={profiles} onPick={pick} />}
      {profile && <Me key={profile.id} profile={profile} />}
      {profile && profiles.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          換人看：
          {profiles
            .filter((p) => p.id !== profile.id)
            .map((p) => (
              <Button key={p.id} variant="outline" onClick={() => pick(p.id)}>
                {p.name}
              </Button>
            ))}
        </div>
      )}
    </main>
  )
}
