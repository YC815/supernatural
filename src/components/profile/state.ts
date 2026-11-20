import { emptyFields, fieldsFromDraft, switchCalendar } from './logic'
import type { Calendar, FieldKey, FormFields, ProfileDraft } from './logic'

/** 表單的單一狀態來源。 */
export interface State {
  fields: FormFields
  /** 城市搜尋框的文字（與 fields.city 分開：打字中還沒選定） */
  cityQuery: string
  /** 已離開過的欄位；離開後才即時顯示錯誤 */
  touched: Partial<Record<FieldKey, boolean>>
  submitted: boolean
  submitting: boolean
  submitError: string | null
}

export type Action =
  | { type: 'set'; patch: Partial<FormFields> }
  | { type: 'calendar'; calendar: Calendar }
  | { type: 'query'; query: string }
  | { type: 'touch'; key: FieldKey }
  | { type: 'submit' }
  | { type: 'submitting' }
  | { type: 'done' }
  | { type: 'fail'; message: string }

export function initState(initial?: ProfileDraft): State {
  const fields = initial ? fieldsFromDraft(initial) : emptyFields
  return {
    fields,
    cityQuery: fields.city?.name ?? '',
    touched: {},
    submitted: false,
    submitting: false,
    submitError: null,
  }
}

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'set':
      return { ...state, fields: { ...state.fields, ...action.patch }, submitError: null }
    case 'calendar':
      return { ...state, fields: switchCalendar(state.fields, action.calendar) }
    case 'query':
      return { ...state, cityQuery: action.query }
    case 'touch':
      return state.touched[action.key] ? state : { ...state, touched: { ...state.touched, [action.key]: true } }
    case 'submit':
      return { ...state, submitted: true, submitError: null }
    case 'submitting':
      return { ...state, submitting: true, submitError: null }
    case 'done':
      return { ...state, submitting: false }
    case 'fail':
      return { ...state, submitting: false, submitError: action.message }
  }
}
