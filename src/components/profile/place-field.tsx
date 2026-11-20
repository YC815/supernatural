'use client'

import { useMemo } from 'react'
import type { Dispatch } from 'react'
import { Button } from '@/components/ui/button'
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox'
import { Input } from '@/components/ui/input'
import { searchCities } from '@/data/cities'
import type { City } from '@/data/cities'
import type { FieldProps } from './date-time-fields'
import { Field, FieldGroup, describedBy } from './field'
import { formatCoords } from './logic'
import type { CityPick, FormFields } from './logic'
import type { Action, State } from './state'

function sameCity(a: CityPick, b: CityPick): boolean {
  return a.name === b.name && a.latitude === b.latitude && a.longitude === b.longitude
}

function allTimezones(): string[] {
  return typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : []
}

function CitySearch({
  fields,
  cityQuery,
  dispatch,
  error,
}: FieldProps & { cityQuery: string }) {
  const err = error('city')
  const items = useMemo(() => searchCities(cityQuery), [cityQuery])
  const picked = fields.city
  const empty = cityQuery.trim() === ''

  return (
    <Field
      name="city"
      label="出生城市"
      htmlFor="profile-city"
      required
      hint="中文或英文都能搜，例如「台北」「Tokyo」。城市表存在本機，不會送出去。"
      error={err}
    >
      <Combobox<City | CityPick>
        items={items}
        filter={null}
        value={picked}
        inputValue={cityQuery}
        autoHighlight
        itemToStringLabel={(c) => c.name}
        isItemEqualToValue={(a, b) => sameCity(a as CityPick, b as CityPick)}
        onInputValueChange={(query) => dispatch({ type: 'query', query })}
        onValueChange={(city) => {
          dispatch({ type: 'set', patch: { city: (city as CityPick | null) ?? null } })
          dispatch({ type: 'touch', key: 'city' })
        }}
      >
        <ComboboxInput
          id="profile-city"
          placeholder="輸入城市名稱"
          autoComplete="off"
          showClear={!!picked || !empty}
          aria-invalid={!!err || undefined}
          aria-required="true"
          aria-describedby={describedBy('city', true, err)}
          className="h-11 [&_input]:text-base"
        />
        <ComboboxContent>
          <ComboboxEmpty>{empty ? '輸入城市名稱開始搜尋' : '清單裡沒有這個城市，可改用手動輸入'}</ComboboxEmpty>
          <ComboboxList>
            {(c: City) => (
              <ComboboxItem key={`${c.name}-${c.timezone}`} value={c} className="min-h-11">
                <span>{c.name}</span>
                <span className="text-xs text-muted-foreground">
                  {c.nameEn}・{c.timezone}
                </span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      {picked && (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {formatCoords(picked.latitude, picked.longitude)}　時區 {picked.timezone}
        </p>
      )}
    </Field>
  )
}

function ManualPlace({ fields, dispatch, error }: FieldProps) {
  const zones = useMemo(() => allTimezones(), [])
  const set = (patch: Partial<FormFields>) => dispatch({ type: 'set', patch })
  const touch = (key: 'latitude' | 'longitude' | 'timezone') => () => dispatch({ type: 'touch', key })
  const [latErr, lonErr, tzErr] = [error('latitude'), error('longitude'), error('timezone')]

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3">
        <Field name="latitude" label="緯度" htmlFor="profile-latitude" required hint="北正南負，-90 到 90" error={latErr}>
          <Input
            id="profile-latitude"
            inputMode="decimal"
            autoComplete="off"
            placeholder="25.04"
            value={fields.latitude}
            aria-invalid={!!latErr || undefined}
            aria-required="true"
            aria-describedby={describedBy('latitude', true, latErr)}
            onChange={(e) => set({ latitude: e.target.value })}
            onBlur={touch('latitude')}
            className="h-11 text-base"
          />
        </Field>
        <Field name="longitude" label="經度" htmlFor="profile-longitude" required hint="東正西負，-180 到 180" error={lonErr}>
          <Input
            id="profile-longitude"
            inputMode="decimal"
            autoComplete="off"
            placeholder="121.56"
            value={fields.longitude}
            aria-invalid={!!lonErr || undefined}
            aria-required="true"
            aria-describedby={describedBy('longitude', true, lonErr)}
            onChange={(e) => set({ longitude: e.target.value })}
            onBlur={touch('longitude')}
            className="h-11 text-base"
          />
        </Field>
      </div>
      <Field
        name="timezone"
        label="時區"
        htmlFor="profile-timezone"
        required
        hint="用英文搜尋地區名，例如 Taipei、New_York。當年有沒有夏令時，我們會自動處理。"
        error={tzErr}
      >
        <Combobox<string>
          items={zones}
          value={fields.timezone || null}
          autoHighlight
          onValueChange={(tz) => {
            set({ timezone: tz ?? '' })
            dispatch({ type: 'touch', key: 'timezone' })
          }}
        >
          <ComboboxInput
            id="profile-timezone"
            placeholder="搜尋時區"
            autoComplete="off"
            aria-invalid={!!tzErr || undefined}
            aria-required="true"
            aria-describedby={describedBy('timezone', true, tzErr)}
            className="h-11 [&_input]:text-base"
          />
          <ComboboxContent>
            <ComboboxEmpty>找不到這個時區</ComboboxEmpty>
            <ComboboxList>
              {(tz: string) => (
                <ComboboxItem key={tz} value={tz} className="min-h-11">
                  {tz}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </Field>
    </div>
  )
}

export function PlaceField({
  state,
  dispatch,
  error,
}: {
  state: State
  dispatch: Dispatch<Action>
  error: FieldProps['error']
}) {
  const { fields } = state
  const manual = fields.placeMode === 'manual'
  const common = { fields, dispatch, error }

  return (
    <FieldGroup name="place" legend="出生地" error={null}>
      {manual ? <ManualPlace {...common} /> : <CitySearch {...common} cityQuery={state.cityQuery} />}
      <Button
        type="button"
        variant="ghost"
        className="h-11 w-fit px-2 text-sm text-muted-foreground"
        onClick={() => dispatch({ type: 'set', patch: { placeMode: manual ? 'search' : 'manual' } })}
      >
        {manual ? '改用城市搜尋' : '清單沒有我的城市？手動輸入經緯度'}
      </Button>
    </FieldGroup>
  )
}
