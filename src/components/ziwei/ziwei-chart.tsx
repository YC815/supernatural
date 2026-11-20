import { cn } from '@/lib/utils'
import type { Mutagen, ZiweiChart, ZiweiPalace, ZiweiStar } from '@/engines/ziwei'
import { cellStyle } from './layout'

const MUTAGEN_CLASS: Record<Mutagen, string> = {
  祿: 'bg-good/10 text-good',
  權: 'bg-water/10 text-water',
  科: 'bg-neutral/10 text-neutral',
  忌: 'bg-bad/10 text-bad',
}

function Star({ star, major }: { star: ZiweiStar; major: boolean }) {
  return (
    <li className="flex items-center gap-0.5 whitespace-nowrap">
      <span className={major ? 'font-serif text-sm font-semibold sm:text-base' : 'text-[13px] text-muted-foreground'}>
        {star.name}
      </span>
      {star.brightness && <span className="text-[13px] text-muted-foreground">{star.brightness}</span>}
      {star.mutagen && (
        <span
          className={cn('rounded-sm px-0.5 text-[13px] leading-5 font-medium', MUTAGEN_CLASS[star.mutagen])}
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
        'flex min-h-32 min-w-0 flex-col gap-1 rounded-sm border border-border p-1.5 sm:p-2',
        isSoul && 'ring-1 ring-primary/50 ring-inset',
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
      <div className="mt-auto flex items-end justify-between gap-1 pt-1 text-[13px]">
        <span className="text-muted-foreground tabular-nums">
          {palace.decadal.from}–{palace.decadal.to}
        </span>
        <span className="flex flex-col items-end">
          <span className="flex gap-1">
            {isSoul && <span className="rounded-sm bg-primary px-1 text-[13px] text-primary-foreground">命宮</span>}
            {palace.isBody && (
              <span className="rounded-sm border border-border px-1 text-[13px] text-foreground">身宮</span>
            )}
          </span>
          <span className="font-serif font-medium">{palace.name}</span>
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
    <div className="flex justify-between gap-3 text-[13px] sm:text-sm">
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
      className="flex min-w-0 flex-col justify-center gap-2 border border-border rounded-sm p-3"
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
  const soulPalace = chart.palaces.find((p) => p.branch === chart.soulBranch)
  const summary = `紫微斗數命盤：命宮在${chart.soulBranch}，主星${
    soulPalace && soulPalace.majorStars.length > 0
      ? soulPalace.majorStars.map((s) => s.name).join('、')
      : '無主星'
  }。`
  const ordered = [...chart.palaces].sort((a, b) => {
    if (a.branch === chart.soulBranch) return -1
    if (b.branch === chart.soulBranch) return 1
    return 0
  })

  return (
    <div className="max-w-full" role="group" aria-label="紫微斗數命盤">
      <p className="sr-only">{summary}</p>
      {/* 手機：十二宮清單，命宮排第一 */}
      <div className="flex flex-col gap-2 sm:hidden">
        <Center chart={chart} />
        {ordered.map((p) => (
          <PalaceCell key={p.branch} palace={p} isSoul={p.branch === chart.soulBranch} />
        ))}
      </div>
      {/* 平板以上：4×4 盤 */}
      <div className="hidden overflow-x-auto sm:block" tabIndex={0} aria-label="紫微斗數命盤（可橫向捲動）">
        <div className="grid min-w-[40rem] grid-cols-4 grid-rows-4">
          {chart.palaces.map((p) => (
            <PalaceCell key={p.branch} palace={p} isSoul={p.branch === chart.soulBranch} />
          ))}
          <Center chart={chart} />
        </div>
      </div>
    </div>
  )
}
