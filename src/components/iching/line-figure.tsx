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

export interface Trigram {
  name: string
  nature: string
  symbol: string
}

/** 三爻（由下往上，1＝陽）→ 八卦與自然象。 */
const TRIGRAM_BY_BITS: Record<string, Trigram> = {
  '111': { name: '乾', nature: '天', symbol: '☰' },
  '000': { name: '坤', nature: '地', symbol: '☷' },
  '100': { name: '震', nature: '雷', symbol: '☳' },
  '011': { name: '巽', nature: '風', symbol: '☴' },
  '010': { name: '坎', nature: '水', symbol: '☵' },
  '101': { name: '離', nature: '火', symbol: '☲' },
  '001': { name: '艮', nature: '山', symbol: '☶' },
  '110': { name: '兌', nature: '澤', symbol: '☱' },
}

/** 三爻皆已定才有卦；否則 null。 */
export function trigramOf(lines: (LineSpec | null)[]): Trigram | null {
  if (lines.some((l) => l === null)) return null
  return TRIGRAM_BY_BITS[lines.map((l) => (l?.yang ? '1' : '0')).join('')] ?? null
}

/** 「上乾下坤 · 天地否」；八純卦作「上乾下乾 · 乾為天」。 */
export function trigramCaption(upper: Trigram, lower: Trigram, name: string): string {
  const full = upper === lower ? `${name}為${upper.nature}` : `${upper.nature}${lower.nature}${name}`
  return `上${upper.name}下${lower.name} · ${full}`
}

const bar = 'h-2.5 rounded-full'
const BAR_PLAIN =
  'bg-gradient-to-b from-foreground/85 to-foreground/55 shadow-[0_1px_1px_rgb(0_0_0/0.25)]'
const BAR_CHANGING =
  'bg-gradient-to-b from-primary to-primary/70 shadow-[0_0_10px_1px_var(--primary)] line-glow'

/** 單一爻線。陽＝整條，陰＝中間斷開，變爻有色與微光並標 ○／×。 */
export function LineBar({ spec, rise }: { spec: LineSpec; rise?: boolean }) {
  const tone = spec.changing ? BAR_CHANGING : BAR_PLAIN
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
          'w-5 shrink-0 text-center font-mono text-sm font-bold text-primary',
          !spec.changing && 'invisible',
        )}
      >
        {spec.yang ? '○' : '×'}
      </span>
    </div>
  )
}

export function EmptyRow() {
  return (
    <div className="flex h-5 items-center gap-3">
      <span className="h-2.5 w-full rounded-full border border-dashed border-border" />
      <span className="w-5 shrink-0" />
    </div>
  )
}

/** 一組三爻的標籤；固定高度，未定時只隱形不收合。 */
function TrigramLabel({ role, trigram }: { role: string; trigram: Trigram | null }) {
  return (
    <div
      className={cn(
        'flex h-[68px] w-16 shrink-0 flex-col items-center justify-center rounded-md border border-border/60 text-center transition-opacity',
        !trigram && 'opacity-0',
      )}
    >
      <span className="text-[10px] tracking-widest text-muted-foreground">{role}</span>
      <span className="text-lg leading-6">{trigram?.symbol ?? '·'}</span>
      <span className="text-xs">{trigram ? `${trigram.name} ${trigram.nature}` : '·'}</span>
    </div>
  )
}

/** 卦圖：由上爻排到初爻，index 0 = 初爻。右側標示上、下卦。 */
export function HexagramFigure({
  lines,
  riseLast,
  className,
}: {
  lines: (LineSpec | null)[]
  riseLast?: number
  className?: string
}) {
  const ordered = lines.map((spec, index) => ({ spec, index })).reverse()
  const upper = trigramOf(lines.slice(3))
  const lower = trigramOf(lines.slice(0, 3))
  return (
    <div className={cn('flex w-full max-w-72 items-center gap-3', className)} aria-hidden>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {ordered.map(({ spec, index }) =>
          spec ? (
            <LineBar key={index} spec={spec} rise={index === riseLast} />
          ) : (
            <EmptyRow key={index} />
          ),
        )}
      </div>
      <div className="flex h-[140px] flex-col justify-between">
        <TrigramLabel role="上卦" trigram={upper} />
        <TrigramLabel role="下卦" trigram={lower} />
      </div>
    </div>
  )
}
