import { cn } from '@/lib/utils'
import type { Mutagen, ZiweiChart, ZiweiPalace, ZiweiStar } from '@/engines/ziwei'
import { cellStyle } from './layout'

const MUTAGEN_CLASS: Record<Mutagen, string> = {
  祿: 'bg-emerald-600/15 text-emerald-800 dark:text-emerald-300',
  權: 'bg-sky-600/15 text-sky-800 dark:text-sky-300',
  科: 'bg-amber-600/15 text-amber-800 dark:text-amber-300',
  忌: 'bg-red-600/15 text-red-800 dark:text-red-300',
}

function Star({ star, major }: { star: ZiweiStar; major: boolean }) {
  return (
    <li className="flex items-center gap-0.5 whitespace-nowrap">
      <span className={major ? 'font-serif text-sm font-semibold sm:text-base' : 'text-xs text-muted-foreground'}>
        {star.name}
      </span>
      {star.brightness && <span className="text-[0.65rem] text-muted-foreground">{star.brightness}</span>}
      {star.mutagen && (
        <span
          className={cn('rounded-sm px-0.5 text-[0.65rem] leading-4 font-medium', MUTAGEN_CLASS[star.mutagen])}
          aria-label={`化${star.mutagen}`}
        >
          化{star.mutagen}
        </span>
      )}
    </li>
  )
}

function PalaceCell({ palace, isSoul }: { palace: ZiweiPalace; isSoul: boolean }) {
  return (
    <section
      aria-label={`${palace.name}，${palace.stem}${palace.branch}`}
      style={cellStyle(palace.branch)}
      className={cn(
        'flex min-h-32 min-w-0 flex-col gap-1 border border-border p-1.5 sm:p-2',
        isSoul && 'bg-primary/5 ring-1 ring-primary/40 ring-inset',
      )}
    >
      <ul className="flex flex-wrap gap-x-2 gap-y-0.5">
        {palace.majorStars.map((s) => (
          <Star key={s.name} star={s} major />
        ))}
      </ul>
      <ul className="flex flex-wrap gap-x-1.5">
        {palace.minorStars.map((s) => (
          <Star key={s.name} star={s} major={false} />
        ))}
      </ul>
      <div className="mt-auto flex items-end justify-between gap-1 pt-1 text-xs">
        <span className="text-muted-foreground tabular-nums">
          {palace.decadal.from}–{palace.decadal.to}
        </span>
        <span className="flex flex-col items-end">
          <span className="flex gap-1">
            {isSoul && <span className="rounded-sm bg-primary px-1 text-[0.65rem] text-primary-foreground">命宮</span>}
            {palace.isBody && (
              <span className="rounded-sm bg-foreground/80 px-1 text-[0.65rem] text-background">身宮</span>
            )}
          </span>
          <span className="font-medium">{palace.name}</span>
          <span className="font-serif text-muted-foreground">
            {palace.stem}
            {palace.branch}
          </span>
        </span>
      </div>
    </section>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 text-xs sm:text-sm">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  )
}

function Center({ chart }: { chart: ZiweiChart }) {
  const decadal = chart.currentDecadal
  return (
    <div
      style={{ gridRow: '2 / span 2', gridColumn: '2 / span 2' }}
      className="flex min-w-0 flex-col justify-center gap-2 border border-border bg-muted/30 p-3"
    >
      <dl className="flex flex-col gap-1.5">
        <Info label="公曆" value={chart.solarDate} />
        <Info label="農曆" value={chart.lunarDate} />
        <Info label="干支" value={chart.chineseDate} />
        <Info label="五行局" value={chart.fiveElementsClass} />
        <Info label="命宮地支" value={chart.soulBranch} />
        <Info label="身宮地支" value={chart.bodyBranch} />
        {decadal && (
          <Info label="目前大限" value={`${decadal.palace}（${decadal.from}–${decadal.to} 歲）`} />
        )}
        <Info label={`流年（${chart.asOf}）`} value={`${chart.yearly.stem}${chart.yearly.branch}・命宮在${chart.yearly.soulPalace}`} />
      </dl>
    </div>
  )
}

/** 寬度不足時盤面在容器內橫向捲動，頁面本身不會被撐寬。 */
export function ZiweiChartView({ chart }: { chart: ZiweiChart }) {
  return (
    <div className="max-w-full overflow-x-auto" tabIndex={0} role="group" aria-label="紫微斗數命盤（可橫向捲動）">
      <div className="grid min-w-[40rem] grid-cols-4 grid-rows-4">
        {chart.palaces.map((p) => (
          <PalaceCell key={p.branch} palace={p} isSoul={p.branch === chart.soulBranch} />
        ))}
        <Center chart={chart} />
      </div>
    </div>
  )
}
