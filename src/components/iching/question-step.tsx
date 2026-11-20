'use client'

import type { FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { newSeed } from '@/core/rng'
import type { Timeframe, Topic } from '@/core/types'
import type { Action, Form } from './state'

const TOPICS: Topic[] = ['感情', '事業', '財運', '健康', '學業', '其他']
const TIMEFRAMES: Timeframe[] = ['三個月', '今年', '不限']

function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: T[]
  value: T
  onChange: (next: T) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium">{label}</span>
      <ToggleGroup
        aria-label={label}
        variant="outline"
        spacing={2}
        className="flex-wrap"
        value={[value]}
        onValueChange={(next) => next[0] && onChange(next[0] as T)}
      >
        {options.map((o) => (
          <ToggleGroupItem key={o} value={o} className="h-11 min-w-16 px-4 text-base">
            {o}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}

export function QuestionStep({
  form,
  dispatch,
}: {
  form: Form
  dispatch: (action: Action) => void
}) {
  const ready = form.question.trim().length > 0

  function submit(event: FormEvent) {
    event.preventDefault()
    if (ready) dispatch({ type: 'begin', seed: newSeed() })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-7">
      <div className="flex flex-col gap-2">
        <Label htmlFor="question" className="text-sm font-medium">
          你想問什麼事？
        </Label>
        <Textarea
          id="question"
          required
          maxLength={200}
          rows={3}
          className="min-h-24 text-base"
          placeholder="例：這個月底要不要接下新的工作邀請？"
          value={form.question}
          onChange={(e) => dispatch({ type: 'form', patch: { question: e.target.value } })}
        />
        <p className="text-xs text-muted-foreground">問一件具體的事，心裡默念，比問得很廣更清楚。</p>
      </div>
      <Choice
        label="類別"
        options={TOPICS}
        value={form.topic}
        onChange={(topic) => dispatch({ type: 'form', patch: { topic } })}
      />
      <Choice
        label="時間範圍"
        options={TIMEFRAMES}
        value={form.timeframe}
        onChange={(timeframe) => dispatch({ type: 'form', patch: { timeframe } })}
      />
      <Button type="submit" disabled={!ready} className="h-11 min-h-11 text-base">
        靜心，開始起卦
      </Button>
    </form>
  )
}
