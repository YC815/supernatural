import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { BaziChart, DaYunStep, Pillar } from '@/engines/bazi'
import { BRANCH_ELEMENT, ELEMENTS, ELEMENT_BAR, ELEMENT_TEXT, STEM_ELEMENT, elementClass } from './elements'

const ELEMENT_CHIP: Record<(typeof ELEMENTS)[number], string> = {
  木: 'border-wood/40 bg-wood/15 text-wood',
  火: 'border-fire/40 bg-fire/15 text-fire',
  土: 'border-earth/40 bg-earth/15 text-earth',
  金: 'border-metal/40 bg-metal/15 text-metal',
  水: 'border-water/40 bg-water/15 text-water',
}

function chipClass(char: string): string {
  const el = STEM_ELEMENT[char] ?? BRANCH_ELEMENT[char]
  return el ? ELEMENT_CHIP[el] : elementClass(char)
}

type PillarKey = 'year' | 'month' | 'day' | 'hour'

const COLUMNS: { key: PillarKey; label: string }[] = [
  { key: 'year', label: '年柱' },
  { key: 'month', label: '月柱' },
  { key: 'day', label: '日柱' },
  { key: 'hour', label: '時柱' },
]

function Glyph({ char, className }: { char: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex size-11 items-center justify-center rounded-lg border-2 font-serif text-2xl leading-none sm:size-12 sm:text-3xl',
        chipClass(char),
        className,
      )}
    >
      {char}
    </span>
  )
}

function StemCell({ pillar, isDay }: { pillar: Pillar; isDay: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <Glyph char={pillar.gan} />
      {isDay && <Badge className="px-1.5 text-[0.7rem]">日主</Badge>}
    </div>
  )
}

function HiddenCell({ pillar }: { pillar: Pillar }) {
  return (
    <ul className="flex flex-col items-center gap-1 text-sm">
      {pillar.hiddenStems.map((h) => (
        <li key={h.gan} className="flex items-center gap-1.5" title={h.role}>
          <span
            className={cn(
              'inline-flex size-6 items-center justify-center rounded-md border font-serif text-sm',
              chipClass(h.gan),
            )}
          >
            {h.gan}
          </span>
          <span className="text-xs text-muted-foreground">{h.shiShen}</span>
        </li>
      ))}
    </ul>
  )
}

interface Row {
  label: string
  cell(pillar: Pillar, key: PillarKey): React.ReactNode
}

const ROWS: Row[] = [
  { label: '天干', cell: (p, key) => <StemCell pillar={p} isDay={key === 'day'} /> },
  { label: '地支', cell: (p) => <Glyph char={p.zhi} /> },
  { label: '藏干', cell: (p) => <HiddenCell pillar={p} /> },
  { label: '十神', cell: (p) => <span className="text-sm">{p.ganShiShen}</span> },
]

function PillarsTable({ chart }: { chart: BaziChart }) {
  const columns = COLUMNS.filter((c) => chart.pillars[c.key])
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[19rem] border-collapse text-center">
        <caption className="sr-only">四柱：年月日時的天干、地支、藏干與十神</caption>
        <thead>
          <tr>
            <td />
            {columns.map((c) => (
              <th key={c.key} scope="col" className="px-2 pb-2 text-xs font-normal text-muted-foreground">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row.label} className="border-t border-border">
              <th scope="row" className="w-12 py-3 pr-2 text-left text-xs font-normal text-muted-foreground">
                {row.label}
              </th>
              {columns.map((c) => (
                <td
                  key={c.key}
                  className={cn('px-2 py-3 align-middle', c.key === 'day' && 'bg-muted/50')}
                >
                  {row.cell(chart.pillars[c.key] as Pillar, c.key)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ElementCounts({ chart }: { chart: BaziChart }) {
  const max = Math.max(1, ...ELEMENTS.map((e) => chart.elements[e]))
  const BAR: Record<(typeof ELEMENTS)[number], string> = {
    木: 'bg-wood',
    火: 'bg-fire',
    土: 'bg-earth',
    金: 'bg-metal',
    水: 'bg-water',
  }
  return (
    <ul className="grid grid-cols-5 gap-2" aria-label="五行個數">
      {ELEMENTS.map((e) => (
        <li key={e} className="flex flex-col items-center gap-1.5 rounded-lg border border-border bg-card p-2">
          <span
            className={cn(
              'inline-flex size-8 items-center justify-center rounded-md border font-serif text-base font-semibold',
              ELEMENT_TEXT[e],
              ELEMENT_CHIP[e],
            )}
          >
            {e}
          </span>
          <span
            className={cn('w-full rounded-full', ELEMENT_BAR[e], BAR[e])}
            style={{ height: `${Math.max(6, (chart.elements[e] / max) * 32)}px` }}
            aria-hidden
          />
          <span className="text-sm font-medium tabular-nums">{chart.elements[e]}</span>
        </li>
      ))}
    </ul>
  )
}

function DaYunItem({ step }: { step: DaYunStep }) {
  const [gan, zhi] = Array.from(step.ganZhi)
  return (
    <li className="flex w-24 shrink-0 flex-col items-center gap-1.5 rounded-lg border border-border bg-card px-2 py-3">
      <span className="flex gap-1 font-serif text-xl leading-none">
        <span className={cn('inline-flex size-7 items-center justify-center rounded-md border', chipClass(gan))}>
          {gan}
        </span>
        <span className={cn('inline-flex size-7 items-center justify-center rounded-md border', chipClass(zhi))}>
          {zhi}
        </span>
      </span>
      <span className="text-xs tabular-nums">
        {step.startAge}–{step.endAge} 歲
      </span>
      <span className="text-xs text-muted-foreground tabular-nums">
        {step.startYear}–{step.endYear}
      </span>
    </li>
  )
}

function startText({ years, months, days }: BaziChart['daYun']['start']): string {
  return `出生後 ${years} 年 ${months} 個月 ${days} 天起運`
}

export function BaziChartView({ chart }: { chart: BaziChart }) {
  const { dayMaster, daYun } = chart
  return (
    <div className="flex flex-col gap-8">
      <p className="text-sm text-muted-foreground">
        日主{' '}
        <span
          className={cn(
            'inline-flex size-6 items-center justify-center rounded-md border font-serif text-sm',
            ELEMENT_TEXT[dayMaster.element],
            ELEMENT_CHIP[dayMaster.element],
          )}
        >
          {dayMaster.gan}
        </span>
        （{dayMaster.yang ? '陽' : '陰'}
        {dayMaster.element}）　月令 {chart.monthOrder.zhi}（{chart.monthOrder.shiShen}）
      </p>

      {!chart.timeKnown && (
        <p role="note" className="rounded-md border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
          時辰不詳，只排年月日三柱；大運以 12:00 計，為近似值。
        </p>
      )}

      <PillarsTable chart={chart} />

      <section className="flex flex-col gap-3" aria-labelledby="bazi-elements">
        <h3 id="bazi-elements" className="text-sm font-medium">
          五行個數
        </h3>
        <ElementCounts chart={chart} />
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="bazi-dayun">
        <h3 id="bazi-dayun" className="text-sm font-medium">
          大運
          <span className="ml-2 text-xs font-normal text-muted-foreground">
            {daYun.forward ? '順行' : '逆行'}，{startText(daYun.start)}
          </span>
        </h3>
        <ol className="flex gap-2 overflow-x-auto pb-2" aria-label="大運（虛歲與西曆年）">
          {daYun.steps.map((s) => (
            <DaYunItem key={s.index} step={s} />
          ))}
        </ol>
      </section>
    </div>
  )
}
