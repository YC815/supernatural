'use client'

import { useRef } from 'react'
import type { Dispatch, RefObject } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { FieldGroup, describedBy } from './field'
import { resolveDate } from './logic'
import type { Calendar, FieldKey, FormFields } from './logic'
import type { Action } from './state'

export interface FieldProps {
  fields: FormFields
  dispatch: Dispatch<Action>
  /** 目前該顯示的錯誤 */
  error: (key: FieldKey) => string | null
}

const CALENDARS: { value: Calendar; label: string }[] = [
  { value: 'solar', label: '公曆' },
  { value: 'lunar', label: '農曆' },
]

const digitsOnly = (s: string) => s.replace(/\D/g, '')

/** 數字輸入：只收數字，不用 type=number（避免滾輪與微調鈕誤改值）。 */
function Digits({
  id,
  label,
  suffix,
  width,
  maxLength,
  value,
  invalid,
  describedById,
  disabled,
  required,
  inputRef,
  onValue,
  onBlur,
}: {
  id: string
  label: string
  suffix: string
  width: string
  maxLength: number
  value: string
  invalid: boolean
  describedById: string | undefined
  disabled?: boolean
  required?: boolean
  inputRef?: RefObject<HTMLInputElement | null>
  onValue: (next: string, grew: boolean) => void
  onBlur: () => void
}) {
  return (
    <div className="flex items-center gap-1.5">
      <Input
        id={id}
        ref={inputRef}
        inputMode="numeric"
        autoComplete="off"
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-required={required || undefined}
        aria-describedby={describedById}
        maxLength={maxLength}
        disabled={disabled}
        value={value}
        onChange={(e) => {
          const next = digitsOnly(e.target.value)
          onValue(next, next.length > value.length)
        }}
        onBlur={onBlur}
        className={`h-11 ${width} text-center text-base`}
      />
      <span aria-hidden className="text-sm text-muted-foreground">
        {suffix}
      </span>
    </div>
  )
}

export function CalendarSwitch({ fields, dispatch }: Pick<FieldProps, 'fields' | 'dispatch'>) {
  return (
    <ToggleGroup
      aria-label="曆法"
      variant="outline"
      spacing={2}
      value={[fields.calendar]}
      onValueChange={(next) => next[0] && dispatch({ type: 'calendar', calendar: next[0] as Calendar })}
    >
      {CALENDARS.map((c) => (
        <ToggleGroupItem key={c.value} value={c.value} className="h-11 min-w-20 px-4 text-base">
          {c.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

export function DateField({ fields, dispatch, error }: FieldProps) {
  const monthRef = useRef<HTMLInputElement>(null)
  const dayRef = useRef<HTMLInputElement>(null)
  const err = error('date')
  const lunar = fields.calendar === 'lunar'
  const resolved = resolveDate(fields)
  const touch = () => dispatch({ type: 'touch', key: 'date' })
  const desc = describedBy('date', false, err)
  const set = (patch: Partial<FormFields>) => dispatch({ type: 'set', patch })

  return (
    <FieldGroup name="date" legend={lunar ? '出生日期（農曆）' : '出生日期'} required error={err}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Digits
          id="profile-year"
          required
          label="出生年"
          suffix="年"
          width="w-20"
          maxLength={4}
          value={fields.year}
          invalid={!!err}
          describedById={desc}
          onBlur={touch}
          onValue={(year, grew) => {
            set({ year })
            if (grew && year.length === 4) monthRef.current?.focus()
          }}
        />
        <Digits
          id="profile-month"
          required
          label="出生月"
          suffix="月"
          width="w-14"
          maxLength={2}
          value={fields.month}
          invalid={!!err}
          describedById={desc}
          inputRef={monthRef}
          onBlur={touch}
          onValue={(month, grew) => {
            set({ month })
            if (grew && (month.length === 2 || Number(month) > 1)) dayRef.current?.focus()
          }}
        />
        <Digits
          id="profile-day"
          required
          label="出生日"
          suffix="日"
          width="w-14"
          maxLength={2}
          value={fields.day}
          invalid={!!err}
          describedById={desc}
          inputRef={dayRef}
          onBlur={touch}
          onValue={(day) => set({ day })}
        />
      </div>
      {lunar && (
        <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2.5 text-sm">
          <Checkbox checked={fields.leap} onCheckedChange={(leap) => set({ leap })} />
          閏月
        </label>
      )}
      {lunar && (
        <p className="text-sm" aria-live="polite">
          {resolved.ok ? (
            <>
              相當於公曆 <span className="font-medium tabular-nums">{resolved.date}</span>
            </>
          ) : (
            <span className="text-muted-foreground">填好農曆年月日後，這裡顯示對應的公曆日期。</span>
          )}
        </p>
      )}
      {!lunar && (
        <p className="text-xs text-muted-foreground">西元年，4 位數。查舊資料用分開填的欄位比日曆選單快。</p>
      )}
    </FieldGroup>
  )
}

const UNKNOWN_NOTE = '勾了時辰不詳的影響：八字只排年月日三柱、紫微斗數不排盤、占星不算宮位（上升星座也不排）。'

export function TimeField({ fields, dispatch, error }: FieldProps) {
  const minuteRef = useRef<HTMLInputElement>(null)
  const err = error('time')
  const unknown = fields.timeUnknown
  const touch = () => dispatch({ type: 'touch', key: 'time' })
  const desc = describedBy('time', true, err)
  const set = (patch: Partial<FormFields>) => dispatch({ type: 'set', patch })

  return (
    <FieldGroup
      name="time"
      legend="出生時間"
      required={!unknown}
      hint="24 小時制，填當時的鐘面時間；若當時有夏令時，照鐘面填就好，下方會自動扣回。"
      error={err}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Digits
          id="profile-hour"
          required={!unknown}
          label="出生時（0–23）"
          suffix="時"
          width="w-14"
          maxLength={2}
          value={fields.hour}
          invalid={!!err}
          describedById={desc}
          disabled={unknown}
          onBlur={touch}
          onValue={(hour, grew) => {
            set({ hour })
            if (grew && (hour.length === 2 || Number(hour) > 2)) minuteRef.current?.focus()
          }}
        />
        <Digits
          id="profile-minute"
          required={!unknown}
          label="出生分（0–59）"
          suffix="分"
          width="w-14"
          maxLength={2}
          value={fields.minute}
          invalid={!!err}
          describedById={desc}
          disabled={unknown}
          inputRef={minuteRef}
          onBlur={touch}
          onValue={(minute) => set({ minute })}
        />
      </div>
      <div className="flex flex-col">
        <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2.5 text-sm">
          <Checkbox
            checked={unknown}
            aria-describedby="profile-time-unknown-note"
            onCheckedChange={(timeUnknown) => set({ timeUnknown })}
          />
          時辰不詳
        </label>
        <p id="profile-time-unknown-note" className="text-sm text-muted-foreground">
          {UNKNOWN_NOTE}
        </p>
      </div>
    </FieldGroup>
  )
}
