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

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function Paragraphs({ items, lead = false }: { items: Cited[]; lead?: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      {items.map((item, i) => (
        <p key={i} className={cn(lead ? 'text-xl leading-9 font-medium' : 'leading-8')}>
          {item.text}
        </p>
      ))}
    </div>
  )
}

function Portrait({ data }: { data: NatalIntegration }) {
  return (
    <div className="flex flex-col gap-10">
      <Paragraphs items={data.portrait} lead />
      {data.topics.map((t, i) => (
        <Block key={i} title={t.topic}>
          <p className="leading-8">{t.text}</p>
        </Block>
      ))}
      {data.consensus.length > 0 && (
        <Block title="幾套命盤都這樣說">
          <Paragraphs items={data.consensus} />
        </Block>
      )}
      {data.conflicts.length > 0 && (
        <Block title="說法不一樣的地方">
          {data.conflicts.map((c, i) => (
            <div key={i} className="flex flex-col gap-3 rounded-lg border border-border p-4">
              <p className="leading-8 font-medium">{c.text}</p>
              {c.sides.map((side, j) => (
                <p key={j} className="text-sm leading-7">
                  <span className="font-medium">{engineName(side.engine)}：</span>
                  {side.position}
                </p>
              ))}
            </div>
          ))}
        </Block>
      )}
      {data.advice.length > 0 && (
        <Block title="可以試試">
          <ul className="flex list-disc flex-col gap-2 pl-5 leading-8">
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
        <div role="alert" className="flex flex-col items-start gap-2 text-sm">
          <p className="text-destructive">整合失敗：{state.message}</p>
          <Button type="button" variant="outline" onClick={state.retry}>
            重新整合
          </Button>
        </div>
      )
    default: {
      const text =
        state.status === 'waiting' && state.done < state.total
          ? `${state.done} / ${state.total} 張命盤看完了，全部看完就合起來講`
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
    <section className="flex flex-col gap-3 rounded-xl border border-border p-4">
      <h3 className="text-base font-semibold">{engineName(engine)}</h3>
      {state.status === 'ready' && (
        <>
          <p className="leading-8 font-medium">{state.stage.verdict}</p>
          <ul className="flex flex-col gap-2">
            {state.stage.points.map((p, i) => (
              <li key={i} className="text-sm leading-7">
                {p.text}
              </li>
            ))}
          </ul>
        </>
      )}
      {state.status === 'loading' && <Skeleton className="h-5 w-3/4" />}
      {state.status === 'error' && <p className="text-sm text-destructive">{state.message}</p>}
      {state.status === 'unconfigured' && <p className="text-sm text-muted-foreground">還沒設定 LLM，只有排盤。</p>}
      <Link
        href={`/profiles/${profileId}`}
        className="w-fit text-sm text-muted-foreground underline-offset-4 hover:underline"
      >
        看完整命盤 →
      </Link>
    </section>
  )
}

function Me({ profile }: { profile: ProfileResponse }) {
  const { natal, reload, interpretation } = useNatal(profile.id)
  const integration = useIntegration(profile.id, natal, interpretation)

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{profile.name}，這是你</h1>
        <p className="text-sm text-muted-foreground tabular-nums">
          {birthMoment(profile)}・{birthPlace(profile)}
        </p>
      </header>

      {natal.status === 'loading' && <ListSkeleton rows={3} label="排盤中" />}
      {natal.status === 'error' && <LoadError error={natal.error} onRetry={reload} title="載入命盤失敗" />}
      {natal.status === 'ready' && (
        <>
          <section
            aria-label="整體解析"
            className="flex flex-col gap-6 rounded-2xl border-2 border-primary/30 bg-card p-6 sm:p-8"
          >
            <IntegrationPanel state={integration} />
          </section>

          <Block title="每一套命盤各自怎麼說">
            <div className="flex flex-col gap-4">
              {natal.data.readings.map(({ reading }) => (
                <EngineSummary
                  key={reading.engine}
                  engine={reading.engine}
                  state={interpretation(reading.engine)}
                  profileId={profile.id}
                />
              ))}
              {natal.data.failures.map((f) => (
                <section key={f.engine} className="flex flex-col gap-2 rounded-xl border border-dashed border-border p-4">
                  <h3 className="text-base font-semibold">{engineName(f.engine)}</h3>
                  <p className="text-sm text-muted-foreground">這套沒排出來：{f.error}</p>
                  <Link
                    href={`/profiles/${profile.id}/edit`}
                    className="w-fit text-sm text-muted-foreground underline-offset-4 hover:underline"
                  >
                    補資料 →
                  </Link>
                </section>
              ))}
            </div>
          </Block>
        </>
      )}

      <Link href="/ask" className={buttonVariants({ className: 'h-12 min-h-12 text-base' })}>
        想問一件具體的事？去問事
      </Link>
    </div>
  )
}

function Picker({ profiles, onPick }: { profiles: ProfileListResponse; onPick(id: string): void }) {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">要看誰？</h1>
      <div className="flex flex-col gap-2">
        {profiles.map((p) => (
          <Button key={p.id} variant="outline" className="h-12 justify-start text-base" onClick={() => onPick(p.id)}>
            {p.name}
          </Button>
        ))}
      </div>
    </div>
  )
}

function Empty() {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-2xl font-semibold">先認識你</h1>
      <p className="leading-8 text-muted-foreground">
        填一次出生資料，八字、紫微、占星、生命靈數（有填姓名再加姓名學）會一起排好，合成一份講你是怎樣的人的解析。
      </p>
      <Link href="/profiles/new" className={buttonVariants({ className: 'h-12 min-h-12 text-base' })}>
        填出生資料
      </Link>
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
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-5 py-10 sm:py-14">
      {state.status === 'loading' && <ListSkeleton rows={3} label="載入中" />}
      {state.status === 'error' && <LoadError error={state.error} onRetry={reload} />}
      {state.status === 'ready' && profiles.length === 0 && <Empty />}
      {state.status === 'ready' && profiles.length > 0 && picked === '' && <Picker profiles={profiles} onPick={pick} />}
      {profile && <Me key={profile.id} profile={profile} />}
      {profile && profiles.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          換人看：
          {profiles
            .filter((p) => p.id !== profile.id)
            .map((p) => (
              <Button key={p.id} variant="outline" size="sm" onClick={() => pick(p.id)}>
                {p.name}
              </Button>
            ))}
        </div>
      )}
    </main>
  )
}
