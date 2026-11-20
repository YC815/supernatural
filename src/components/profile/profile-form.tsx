'use client'

import { useReducer } from 'react'
import type { FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { CalendarSwitch, DateField, TimeField } from './date-time-fields'
import { Field, FieldGroup, describedBy } from './field'
import { FIELD_ORDER, buildDraft, validate, visibleError } from './logic'
import type { FieldKey, ProfileDraft } from './logic'
import { PlaceField } from './place-field'
import { NormalizePreview } from './preview'
import { initState, reducer } from './state'

export type { ProfileDraft } from './logic'

/** 錯誤時要聚焦的第一個控制項。 */
const FOCUS_ID: Record<FieldKey, string> = {
  date: 'profile-year',
  time: 'profile-hour',
  city: 'profile-city',
  latitude: 'profile-latitude',
  longitude: 'profile-longitude',
  timezone: 'profile-timezone',
  gender: 'profile-gender-male',
}

const GENDERS = [
  { value: 'male', label: '男', id: 'profile-gender-male' },
  { value: 'female', label: '女', id: 'profile-gender-female' },
] as const

export interface ProfileFormProps {
  initial?: ProfileDraft
  onSubmit(draft: ProfileDraft): void | Promise<void>
  submitLabel?: string
}

export function ProfileForm({ initial, onSubmit, submitLabel = '儲存個人檔案' }: ProfileFormProps) {
  const [state, dispatch] = useReducer(reducer, initial, initState)
  const { fields, submitted, submitting, submitError } = state
  const errors = validate(fields)
  const error = (key: FieldKey) => visibleError(fields, key, errors, submitted, !!state.touched[key])
  const genderErr = error('gender')

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (submitting) return
    dispatch({ type: 'submit' })
    const firstBad = FIELD_ORDER.find((key) => errors[key])
    if (firstBad) {
      document.getElementById(FOCUS_ID[firstBad])?.focus()
      return
    }
    const built = buildDraft(fields)
    if (!built.ok) {
      dispatch({ type: 'fail', message: built.error })
      return
    }
    dispatch({ type: 'submitting' })
    try {
      await onSubmit(built.draft)
      dispatch({ type: 'done' })
    } catch (e) {
      dispatch({ type: 'fail', message: e instanceof Error ? e.message : '儲存失敗' })
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-8">
      <Field name="name" label="姓名" htmlFor="profile-name" hint="只用來辨識這份檔案；之後的姓名學也會用到。" error={null}>
        <Input
          id="profile-name"
          autoComplete="off"
          maxLength={40}
          value={fields.name}
          aria-describedby={describedBy('name', true, null)}
          onChange={(e) => dispatch({ type: 'set', patch: { name: e.target.value } })}
          className="h-11 text-base"
        />
      </Field>

      <div className="flex flex-col gap-3">
        <span className="text-sm font-medium">曆法</span>
        <CalendarSwitch fields={fields} dispatch={dispatch} />
      </div>

      <DateField fields={fields} dispatch={dispatch} error={error} />
      <TimeField fields={fields} dispatch={dispatch} error={error} />
      <PlaceField state={state} dispatch={dispatch} error={error} />

      <FieldGroup
        name="gender"
        legend="性別"
        required
        hint="傳統規則（八字大運順逆、紫微排盤）只分男女，所以這裡只有兩個選項。"
        error={genderErr}
      >
        <ToggleGroup
          aria-label="性別"
          variant="outline"
          spacing={2}
          value={fields.gender ? [fields.gender] : []}
          onValueChange={(next) => {
            if (next[0]) dispatch({ type: 'set', patch: { gender: next[0] as 'male' | 'female' } })
            dispatch({ type: 'touch', key: 'gender' })
          }}
        >
          {GENDERS.map((g) => (
            <ToggleGroupItem
              key={g.value}
              id={g.id}
              value={g.value}
              aria-describedby={describedBy('gender', true, genderErr)}
              className="h-11 min-w-20 px-4 text-base"
            >
              {g.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </FieldGroup>

      <Field
        name="fullName"
        label="姓名（選填，算姓名學用）"
        htmlFor="profile-fullname"
        hint="填本名的一到兩字名、單姓或複姓皆可；不填就沒有姓名學。"
        error={null}
      >
        <Input
          id="profile-fullname"
          autoComplete="off"
          maxLength={10}
          value={fields.fullName}
          aria-describedby={describedBy('fullName', true, null)}
          onChange={(e) => dispatch({ type: 'set', patch: { fullName: e.target.value } })}
          className="h-11 text-base"
        />
      </Field>

      <NormalizePreview fields={fields} />

      <div className="flex flex-col gap-3">
        {submitError && (
          <p role="alert" className="text-sm text-destructive">
            {submitError}
          </p>
        )}
        <Button type="submit" disabled={submitting} className="h-11 min-h-11 text-base">
          {submitting ? '儲存中…' : submitLabel}
        </Button>
        <p className="text-xs text-muted-foreground">
          資料只存在這台機器上；產生解讀時才會送給你自己設定的 LLM 供應商。
        </p>
      </div>
    </form>
  )
}
