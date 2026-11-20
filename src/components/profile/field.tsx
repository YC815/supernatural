import type { ReactNode } from 'react'
import { Label } from '@/components/ui/label'

/** 欄位提示與錯誤的 id，輸入元件用 aria-describedby 指向它們。 */
export const hintId = (name: string) => `profile-${name}-hint`
export const errorId = (name: string) => `profile-${name}-error`

export function describedBy(name: string, hasHint: boolean, error: string | null): string | undefined {
  const ids = [hasHint && hintId(name), error && errorId(name)].filter(Boolean)
  return ids.length ? ids.join(' ') : undefined
}

export function FieldError({ name, error }: { name: string; error: string | null }) {
  if (!error) return null
  return (
    <p id={errorId(name)} className="text-sm text-destructive">
      {error}
    </p>
  )
}

export function FieldHint({ name, children }: { name: string; children: ReactNode }) {
  return (
    <p id={hintId(name)} className="text-xs text-muted-foreground">
      {children}
    </p>
  )
}

/** 單一控制項的欄位：標籤、控制項、提示、錯誤。 */
export function Field({
  name,
  label,
  htmlFor,
  required,
  hint,
  error,
  children,
}: {
  name: string
  label: string
  htmlFor: string
  required?: boolean
  hint?: ReactNode
  error: string | null
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
        {required ? (
          <span aria-hidden className="text-muted-foreground">
            *
          </span>
        ) : (
          <span className="text-xs font-normal text-muted-foreground">選填</span>
        )}
      </Label>
      {children}
      {hint && <FieldHint name={name}>{hint}</FieldHint>}
      <FieldError name={name} error={error} />
    </div>
  )
}

/** 群組（多個控制項共用一個標籤）。 */
export function FieldGroup({
  name,
  legend,
  required,
  hint,
  error,
  children,
}: {
  name: string
  legend: string
  required?: boolean
  hint?: ReactNode
  error: string | null
  children: ReactNode
}) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">
        {legend}
        {required && (
          <span aria-hidden className="text-muted-foreground">
            *
          </span>
        )}
      </legend>
      {children}
      {hint && <FieldHint name={name}>{hint}</FieldHint>}
      <FieldError name={name} error={error} />
    </fieldset>
  )
}
