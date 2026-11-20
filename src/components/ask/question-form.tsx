'use client'

import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import Link from 'next/link'
import type { ProfileListResponse } from '@/app/api/contracts'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { SpreadId } from '@/engines/tarot'
import { loadLastProfile, nextProfileId, pickProfileId, saveLastProfile } from './profile-pref'
import { canBegin } from './state'
import type { Action, FormState, TimeframeChoice, TopicChoice } from './state'

const TOPICS: { value: TopicChoice; label: string }[] = [
  { value: 'auto', label: '自動' },
  { value: '感情', label: '感情' },
  { value: '事業', label: '事業' },
  { value: '財運', label: '財運' },
  { value: '健康', label: '健康' },
  { value: '學業', label: '學業' },
  { value: '其他', label: '其他' },
]

const TIMEFRAMES: { value: TimeframeChoice; label: string }[] = [
  { value: 'auto', label: '自動' },
  { value: '三個月', label: '三個月' },
  { value: '今年', label: '今年' },
  { value: '不限', label: '不限' },
]

const SPREADS: { value: SpreadId; label: string }[] = [
  { value: 'three', label: '三張（過去、現在、未來）' },
  { value: 'celtic-cross', label: '凱爾特十字（十張）' },
]

function Group<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (next: T) => void
}) {
  return (
    <ToggleGroup
      aria-label={label}
      variant="outline"
      spacing={2}
      className="flex-wrap"
      value={[value]}
      onValueChange={(next) => next[0] && onChange(next[0] as T)}
    >
      {options.map((o) => (
        <ToggleGroupItem key={o.value} value={o.value} className="h-10 min-h-10 px-3 text-sm">
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

function Field({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">{title}</p>
      {children}
    </div>
  )
}

type Profiles = ProfileListResponse | 'loading' | 'error'

/** 讀個人檔案，載入後自動預選一次。 */
function useProfiles(onPick: (id: string) => void): Profiles {
  const [profiles, setProfiles] = useState<Profiles>('loading')
  useEffect(() => {
    let alive = true
    fetch('/api/profiles')
      .then((res) => (res.ok ? (res.json() as Promise<ProfileListResponse>) : Promise.reject(new Error())))
      .then((items) => {
        if (!alive) return
        setProfiles(items)
        onPick(pickProfileId(items.map((p) => p.id), loadLastProfile()))
      })
      .catch(() => alive && setProfiles('error'))
    return () => {
      alive = false
    }
    // 只在掛載時載一次；onPick 只是 dispatch 的包裝。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return profiles
}

function ProfileChip({
  profiles,
  value,
  onChange,
}: {
  profiles: Profiles
  value: string
  onChange: (id: string) => void
}) {
  if (profiles === 'loading') return <p className="min-h-8 text-xs text-muted-foreground">&nbsp;</p>
  if (profiles === 'error' || profiles.length === 0) {
    return (
      <p className="min-h-8 text-xs text-muted-foreground">
        {profiles === 'error' ? '讀不到個人檔案，這次先不帶。' : '想讓命盤一起參考？'}
        <Link href="/profiles" className="ml-1 underline underline-offset-4">
          建立個人檔案
        </Link>
      </p>
    )
  }
  const ids = profiles.map((p) => p.id)
  const current = profiles.find((p) => p.id === value)
  const next = nextProfileId(ids, value)
  return (
    <div className="flex min-h-8 items-center gap-2 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1">
        {current ? `帶入：${current.name}` : '不帶命盤'}
        <button
          type="button"
          onClick={() => onChange(next)}
          className="ml-1 cursor-pointer text-foreground underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {next === '' ? '取消' : current ? '換' : '帶入'}
        </button>
      </span>
    </div>
  )
}

export function QuestionForm({
  form,
  dispatch,
  onBegin,
}: {
  form: FormState
  dispatch: (action: Action) => void
  onBegin: () => void
}) {
  const profiles = useProfiles((profileId) => dispatch({ type: 'form', patch: { profileId } }))
  const [advanced, setAdvanced] = useState(false)
  const chooseProfile = (profileId: string) => {
    saveLastProfile(profileId)
    dispatch({ type: 'form', patch: { profileId } })
  }
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        if (canBegin(form)) onBegin()
      }}
    >
      <div className="flex flex-col gap-3">
        <Label htmlFor="ask-text" className="text-2xl font-semibold">
          你想問什麼？
        </Label>
        <Textarea
          id="ask-text"
          required
          rows={5}
          autoFocus
          value={form.text}
          placeholder="例如：今年換工作會順利嗎？問得越具體越好。"
          className="min-h-36 text-base"
          onChange={(e) => dispatch({ type: 'form', patch: { text: e.target.value } })}
        />
        <ProfileChip profiles={profiles} value={form.profileId} onChange={chooseProfile} />
      </div>

      <Button type="submit" disabled={!canBegin(form)} className="h-12 min-h-12 text-base">
        開始
      </Button>

      <Collapsible open={advanced} onOpenChange={setAdvanced}>
        <CollapsibleTrigger className="cursor-pointer text-sm text-muted-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50">
          進階{advanced ? '（收起）' : ''}
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="mt-4 flex flex-col gap-5 rounded-xl border border-border p-4">
            <Field title="類別（自動＝讓 LLM 判斷）">
              <Group
                label="類別"
                options={TOPICS}
                value={form.topic}
                onChange={(topic) => dispatch({ type: 'form', patch: { topic } })}
              />
            </Field>
            <Field title="時間範圍">
              <Group
                label="時間範圍"
                options={TIMEFRAMES}
                value={form.timeframe}
                onChange={(timeframe) => dispatch({ type: 'form', patch: { timeframe } })}
              />
            </Field>
            <Field title="塔羅牌陣">
              <Group
                label="塔羅牌陣"
                options={SPREADS}
                value={form.spread}
                onChange={(spread) => dispatch({ type: 'form', patch: { spread } })}
              />
            </Field>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </form>
  )
}
