import { Badge } from '@/components/ui/badge'
import { describePreview, previewBirth, showLocal, toRawBirth } from './logic'
import type { FormFields } from './logic'

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-4">
      <dt className="w-28 shrink-0 text-sm text-muted-foreground">{label}</dt>
      <dd className="text-base">{children}</dd>
    </div>
  )
}

/** 即時預覽 normalizeBirth 的結果。這是表單最有價值的回饋。 */
export function NormalizePreview({ fields }: { fields: FormFields }) {
  // 預覽不需要性別，缺的時候借個值讓 normalizeBirth 能跑。
  const raw = toRawBirth(fields, 'male')
  const result = raw ? previewBirth(raw) : null

  return (
    <section
      aria-labelledby="profile-preview-title"
      className="flex flex-col gap-5 border-t border-border pt-12"
    >
      <h2 id="profile-preview-title" className="font-serif text-2xl font-semibold leading-[1.4] sm:text-3xl">
        換算結果
      </h2>
      <div aria-live="polite" className="flex flex-col gap-3">
        {!raw && (
          <p className="text-base text-muted-foreground">填好日期、時間與出生地後，這裡會顯示排盤實際採用的時間。</p>
        )}
        {result && !result.ok && (
          <p role="alert" className="text-base text-destructive">
            無法換算：{result.error}
          </p>
        )}
        {raw && result?.ok && <PreviewBody raw={raw} birth={result.birth} />}
      </div>
    </section>
  )
}

function PreviewBody({
  raw,
  birth,
}: {
  raw: NonNullable<ReturnType<typeof toRawBirth>>
  birth: Extract<ReturnType<typeof previewBirth>, { ok: true }>['birth']
}) {
  const p = describePreview(raw, birth)

  if (!p.timeKnown) {
    return (
      <p className="step-enter text-base">
        時辰不詳：只採用日期 <span className="font-medium tabular-nums">{raw.date}</span>，不做夏令時與真太陽時校正。
      </p>
    )
  }
  return (
    <dl className="step-enter flex flex-col gap-3">
      <Row label="鐘面時間（你填的）">
        <span className="tabular-nums">{showLocal(p.clock)}</span>
      </Row>
      <Row label="當地民用時間">
        <span className="font-medium tabular-nums">{showLocal(p.civil)}</span>
        {p.dst && (
          <span className="mt-1 flex items-center gap-2 sm:mt-0 sm:ml-2 sm:inline-flex">
            <Badge variant="secondary">夏令時</Badge>
            <span>{p.dst}</span>
          </span>
        )}
        {!p.dst && <span className="ml-2 text-sm text-muted-foreground">當時未實施夏令時</span>}
      </Row>
      <Row label="真太陽時（八字、紫微用）">
        <span className="font-medium tabular-nums">{showLocal(p.trueSolar)}</span>
        <span className="ml-2 text-muted-foreground">{p.solarDiff}</span>
      </Row>
    </dl>
  )
}
