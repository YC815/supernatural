'use client'

import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import Link from 'next/link'
import type { ProfileListResponse } from '@/app/api/contracts'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { SpreadId } from '@/engines/tarot'
import { canBegin } from './state'
import type { Action, FormState, TimeframeChoice, TopicChoice } from './state'

const TOPICS: { value: TopicChoice; label: string }[] = [
  { value: 'auto', label: '自動判斷' },
  { value: '感情', label: '感情' },
  { value: '事業', label: '事業' },
  { value: '財運', label: '財運' },
  { value: '健康', label: '健康' },
  { value: '學業', label: '學業' },
  { value: '其他', label: '其他' },
]

const TIMEFRAMES: { value: TimeframeChoice; label: string }[] = [
  { value: 'auto', label: '自動判斷' },
  { value: '三個月', label: '三個月' },
  { value: '今年', label: '今年' },
  { value: '不限', label: '不限' },
]

const SPREADS: { value: SpreadId; label: string; hint: string }[] = [
  { value: 'three', label: '三張牌陣', hint: '過去、現在、未來。' },
  { value: 'celtic-cross', label: '凱爾特十字', hint: '十張牌，較完整也較長。' },
]

const NO_PROFILE = ''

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

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">{title}</p>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

type ProfilesState = { status: 'loading' } | { status: 'ready'; items: ProfileListResponse } | { status: 'error' }

function useProfiles(): ProfilesState {
  const [state, setState] = useState<ProfilesState>({ status: 'loading' })
  useEffect(() => {
    let alive = true
    fetch('/api/profiles')
      .then((res) => (res.ok ? (res.json() as Promise<ProfileListResponse>) : Promise.reject(new Error())))
      .then((items) => alive && setState({ status: 'ready', items }))
      .catch(() => alive && setState({ status: 'error' }))
    return () => {
      alive = false
    }
  }, [])
  return state
}

function ProfileChoice({
  value,
  onChange,
}: {
  value: string
  onChange: (id: string) => void
}) {
  const profiles = useProfiles()
  if (profiles.status === 'loading') {
    return <p className="min-h-10 text-sm text-muted-foreground">讀取個人檔案…</p>
  }
  if (profiles.status === 'error' || profiles.items.length === 0) {
    return (
      <p className="min-h-10 text-sm text-muted-foreground">
        {profiles.status === 'error' ? '讀不到個人檔案，這次先不帶入。' : '還沒有個人檔案。'}
        <Link href="/profiles" className="ml-1 underline underline-offset-4">
          建立個人檔案
        </Link>
        ，之後問事就能一併參考命盤。
      </p>
    )
  }
  const options = [
    { value: NO_PROFILE, label: '不帶入' },
    ...profiles.items.map((p) => ({ value: p.id, label: p.name })),
  ]
  return <Group label="個人檔案" options={options} value={value} onChange={onChange} />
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
  const spread = SPREADS.find((s) => s.value === form.spread)
  return (
    <form
      className="flex flex-col gap-7"
      onSubmit={(e) => {
        e.preventDefault()
        if (canBegin(form)) onBegin()
      }}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="ask-text" className="text-sm font-medium">
          你想問什麼？
        </Label>
        <Textarea
          id="ask-text"
          required
          rows={4}
          value={form.text}
          placeholder="例如：今年換工作會順利嗎？"
          aria-describedby="ask-text-hint"
          onChange={(e) => dispatch({ type: 'form', patch: { text: e.target.value } })}
        />
        <p id="ask-text-hint" className="text-xs text-muted-foreground">
          問一件具體的事，比問「我的運勢如何」更準確。
        </p>
      </div>

      <Section title="類別" hint="選「自動判斷」時，由 LLM 歸類；沒設定 LLM 則視為「其他」。">
        <Group
          label="類別"
          options={TOPICS}
          value={form.topic}
          onChange={(topic) => dispatch({ type: 'form', patch: { topic } })}
        />
      </Section>

      <Section title="時間範圍">
        <Group
          label="時間範圍"
          options={TIMEFRAMES}
          value={form.timeframe}
          onChange={(timeframe) => dispatch({ type: 'form', patch: { timeframe } })}
        />
      </Section>

      <Section title="塔羅牌陣" hint={spread?.hint}>
        <Group
          label="塔羅牌陣"
          options={SPREADS}
          value={form.spread}
          onChange={(next) => dispatch({ type: 'form', patch: { spread: next } })}
        />
      </Section>

      <Section title="帶入個人檔案（選填）" hint="帶入後，命盤會一併解讀。個人資料只會送給你自己設定的 LLM。">
        <ProfileChoice
          value={form.profileId}
          onChange={(profileId) => dispatch({ type: 'form', patch: { profileId } })}
        />
      </Section>

      <Button type="submit" disabled={!canBegin(form)} className="h-11 min-h-11 text-base">
        靜心，開始起卦
      </Button>
    </form>
  )
}
