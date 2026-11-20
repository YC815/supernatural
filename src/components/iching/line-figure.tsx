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

const TRIGRAM_BITS: Record<string, [boolean, boolean, boolean]> = {
  乾: [true, true, true],
  坤: [false, false, false],
  震: [true, false, false],
  巽: [false, true, true],
  坎: [false, true, false],
  離: [true, false, true],
  艮: [false, false, true],
  兌: [true, true, false],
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

const bar = 'h-3 rounded-sm'
const BAR_PLAIN = 'bg-foreground'
const BAR_CHANGING = 'bg-primary'

function ChangingMark({ yang }: { yang: boolean }) {
  return (
    <svg viewBox="0 0 20 20" className="size-4 text-primary" aria-hidden>
      {yang ? (
        <circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" strokeWidth="3" />
      ) : (
        <g stroke="currentColor" strokeWidth="3" strokeLinecap="round">
          <line x1="5" y1="5" x2="15" y2="15" />
          <line x1="15" y1="5" x2="5" y2="15" />
        </g>
      )}
    </svg>
  )
}

/** 單一爻線。陽＝整條，陰＝中間斷開，變爻用銅金並標幾何 ○／×。 */
export function LineBar({ spec, rise }: { spec: LineSpec; rise?: boolean }) {
  const tone = spec.changing ? BAR_CHANGING : BAR_PLAIN
  return (
    <div
      className={cn('flex h-5 w-full items-center gap-3', rise && 'line-rise')}
      data-changing={spec.changing || undefined}
    >
      <div
        className={cn(
          'flex w-full items-center justify-between',
          spec.changing && 'ring-1 ring-primary/50 ring-offset-4 ring-offset-background',
        )}
      >
        {spec.yang ? (
          <span className={cn(bar, tone, 'w-full')} />
        ) : (
          <>
            <span className={cn(bar, tone, 'w-[44%]')} />
            <span className={cn(bar, tone, 'w-[44%]')} />
          </>
        )}
      </div>
      <span
        aria-hidden
        className={cn(
          'flex w-5 shrink-0 items-center justify-center',
          !spec.changing && 'invisible',
        )}
      >
        <ChangingMark yang={spec.yang} />
      </span>
    </div>
  )
}

export function EmptyRow() {
  return (
    <div className="flex h-5 items-center gap-3">
      <span className="h-3 w-full rounded-sm border border-dashed border-border" />
      <span className="w-5 shrink-0" />
    </div>
  )
}

/** 八卦小 SVG 圖示（上爻在頂、初爻在底）。 */
function TrigramSvg({ name }: { name: string }) {
  const bits = TRIGRAM_BITS[name]
  if (!bits) return null
  const rows = [bits[2], bits[1], bits[0]]
  return (
    <svg viewBox="0 0 28 18" className="h-4 w-6 text-foreground" aria-hidden>
      {rows.map((yang, i) => {
        const y = i * 6 + 1
        return yang ? (
          <rect key={i} x="2" y={y} width="24" height="3.5" rx="1.75" fill="currentColor" />
        ) : (
          <g key={i} fill="currentColor">
            <rect x="2" y={y} width="10" height="3.5" rx="1.75" />
            <rect x="16" y={y} width="10" height="3.5" rx="1.75" />
          </g>
        )
      })}
    </svg>
  )
}

/** 一組三爻的標籤；固定高度，未定時只隱形不收合。 */
function TrigramLabel({ role, trigram }: { role: string; trigram: Trigram | null }) {
  return (
    <div
      className={cn(
        'flex h-[68px] w-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-sm border border-border text-center transition-opacity',
        !trigram && 'opacity-0',
      )}
    >
      <span className="text-[13px] tracking-widest text-muted-foreground">{role}</span>
      {trigram ? <TrigramSvg name={trigram.name} /> : <span className="text-lg leading-4">·</span>}
      <span className="font-serif text-[13px] font-medium">{trigram ? `${trigram.name} ${trigram.nature}` : '·'}</span>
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
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        {ordered.map(({ spec, index }) =>
          spec ? (
            <LineBar key={index} spec={spec} rise={index === riseLast} />
          ) : (
            <EmptyRow key={index} />
          ),
        )}
      </div>
      <div className="flex h-[160px] flex-col justify-between">
        <TrigramLabel role="上卦" trigram={upper} />
        <TrigramLabel role="下卦" trigram={lower} />
      </div>
    </div>
  )
}
