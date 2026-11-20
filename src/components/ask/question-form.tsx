'use client'

import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import Link from 'next/link'
import type { ProfileListResponse } from '@/app/api/contracts'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { SpreadId } from '@/engines/tarot'
import { loadLastProfile, nextProfileId, pickProfileId, saveLastProfile } from './profile-pref'
import { canBegin } from './state'
import type { Action, FormState, TimeframeChoice, TopicChoice } from './state'

const TOPICS: { value: TopicChoice; label: string }[] = [
  { value: 'auto', label: '讓系統判斷' },
  { value: '感情', label: '感情' },
  { value: '事業', label: '事業' },
  { value: '財運', label: '財運' },
  { value: '健康', label: '健康' },
  { value: '學業', label: '學業' },
  { value: '其他', label: '其他' },
]

const TIMEFRAMES: { value: TimeframeChoice; label: string }[] = [
  { value: 'auto', label: '讓系統判斷' },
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
        <ToggleGroupItem key={o.value} value={o.value} className="h-10 min-h-10 px-3 text-base">
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

function Field({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-serif text-xl font-semibold">{title}</h2>
      {children}
    </div>
  )
}

const EXAMPLES = ['下個月換工作順不順？', '我跟他還有機會復合嗎？', '今年適不適合買房？']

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

const NONE = 'none'

function ProfileChip({
  profiles,
  value,
  onChange,
}: {
  profiles: Profiles
  value: string
  onChange: (id: string) => void
}) {
  if (profiles === 'loading') return <p className="min-h-8 text-sm text-muted-foreground">&nbsp;</p>
  if (profiles === 'error' || profiles.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {profiles === 'error' ? '讀不到個人檔案，這次先不帶。' : '想讓命盤一起參考？'}
        <Link href="/profiles" className="ml-1 underline underline-offset-4">
          建立個人檔案
        </Link>
      </p>
    )
  }
  if (profiles.length > 2) {
    const items = [{ value: NONE, label: '不帶命盤' }, ...profiles.map((p) => ({ value: p.id, label: p.name }))]
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span id="ask-profile-label">帶入命盤</span>
        <Select
          items={items}
          value={value === '' ? NONE : value}
          onValueChange={(next) => onChange(next === null || next === NONE ? '' : next)}
        >
          <SelectTrigger aria-labelledby="ask-profile-label" className="min-w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {items.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    )
  }
  const ids = profiles.map((p) => p.id)
  const current = profiles.find((p) => p.id === value)
  const next = nextProfileId(ids, value)
  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <span>{current ? `帶入：${current.name}` : '不帶命盤'}</span>
      <Button type="button" variant="outline" onClick={() => onChange(next)}>
        {next === '' ? '取消' : current ? '換' : '帶入'}
      </Button>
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
  const chooseProfile = (profileId: string) => {
    saveLastProfile(profileId)
    dispatch({ type: 'form', patch: { profileId } })
  }
  const ready = canBegin(form)
  const fillExample = (text: string) => {
    dispatch({ type: 'form', patch: { text } })
    document.getElementById('ask-text')?.focus()
  }
  return (
    <form
      className="flex flex-col gap-12"
      onSubmit={(e) => {
        e.preventDefault()
        if (ready) onBegin()
      }}
    >
      <div className="flex flex-col gap-5">
        <h1 id="ask-title" className="font-serif text-4xl sm:text-5xl font-semibold leading-[1.3]">
          你想問什麼？
        </h1>
        <p className="reading text-muted-foreground">
          易經、梅花、塔羅、籤詩、卜卦占星一起算，再整合成一個答案。
        </p>
        <Textarea
          id="ask-text"
          aria-labelledby="ask-title"
          rows={5}
          autoFocus
          value={form.text}
          placeholder="問得越具體越好。"
          className="min-h-48 rounded-sm bg-card text-lg leading-8"
          onChange={(e) => dispatch({ type: 'form', patch: { text: e.target.value } })}
        />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-sm text-muted-foreground">不知道怎麼問？</span>
          {EXAMPLES.map((q) => (
            <Button key={q} type="button" variant="ghost" className="text-muted-foreground" onClick={() => fillExample(q)}>
              {q}
            </Button>
          ))}
        </div>
        <ProfileChip profiles={profiles} value={form.profileId} onChange={chooseProfile} />
      </div>

      <div className="flex flex-col gap-8">
        <Field title="類別">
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

      <div className="flex flex-col gap-2">
        <Button
          type="submit"
          disabled={!ready}
          aria-describedby={ready ? undefined : 'ask-hint'}
          className="h-12 text-base"
        >
          開始
        </Button>
        {!ready && (
          <p id="ask-hint" className="text-sm text-muted-foreground">
            先寫下你的問題
          </p>
        )}
      </div>
    </form>
  )
}
