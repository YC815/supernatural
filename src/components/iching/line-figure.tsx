import { cn } from '@/lib/utils'
import type { LineValue } from '@/engines/iching'

/** 顯示用對照：6/7/8/9 → 爻線樣式。 */
export const LINE_NAME: Record<LineValue, string> = {
  6: '老陰',
  7: '少陽',
  8: '少陰',
  9: '老陽',
}

export interface LineSpec {
  yang: boolean
  /** 老陰、老陽 */
  changing: boolean
  value?: LineValue
}

export function specOf(value: LineValue): LineSpec {
  return { yang: value === 7 || value === 9, changing: value === 6 || value === 9, value }
}

const bar = 'h-2.5 rounded-full'

/** 單一爻線。陽＝整條，陰＝中間斷開。 */
export function LineBar({ spec, rise }: { spec: LineSpec; rise?: boolean }) {
  const tone = spec.changing ? 'bg-primary' : 'bg-foreground/70'
  return (
    <div
      className={cn('flex h-5 w-full items-center gap-3', rise && 'line-rise')}
      data-changing={spec.changing || undefined}
    >
      <div className="flex w-full items-center justify-between">
        {spec.yang ? (
          <span className={cn(bar, tone, 'w-full')} />
        ) : (
          <>
            <span className={cn(bar, tone, 'w-[45%]')} />
            <span className={cn(bar, tone, 'w-[45%]')} />
          </>
        )}
      </div>
      <span
        aria-hidden
        className={cn(
          'w-5 shrink-0 text-center font-mono text-sm text-muted-foreground',
          !spec.changing && 'invisible',
        )}
      >
        {spec.yang ? '○' : '×'}
      </span>
    </div>
  )
}

/** 卦圖：由上爻排到初爻，index 0 = 初爻。 */
export function HexagramFigure({
  lines,
  riseLast,
}: {
  lines: (LineSpec | null)[]
  riseLast?: number
}) {
  const ordered = lines.map((spec, index) => ({ spec, index })).reverse()
  return (
    <div className="flex w-full max-w-56 flex-col gap-1" aria-hidden>
      {ordered.map(({ spec, index }) =>
        spec ? (
          <LineBar key={index} spec={spec} rise={index === riseLast} />
        ) : (
          <div key={index} className="flex h-5 items-center gap-3">
            <span className="h-2.5 w-full rounded-full border border-dashed border-border" />
            <span className="w-5 shrink-0" />
          </div>
        ),
      )}
    </div>
  )
}
