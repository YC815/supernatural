import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { hexagramByNumber } from '@/data/iching'
import type { Hexagram } from '@/data/iching'
import type { HexRef } from '@/engines/iching'
import { HexagramFigure, specOf } from './line-figure'
import type { LineSpec } from './line-figure'
import type { Action, Result } from './state'

const delay = (ms: number) => ({ animationDelay: `${ms}ms` })

function HexagramBlock({
  title,
  hexagram,
  lines,
}: {
  title: string
  hexagram: Hexagram
  lines: LineSpec[]
}) {
  return (
    <section className="flex flex-col items-center gap-3" aria-label={title}>
      <span className="text-xs tracking-widest text-muted-foreground">{title}</span>
      <span className="text-6xl leading-none" aria-hidden>
        {hexagram.symbol}
      </span>
      <h3 className="text-xl font-medium">
        {hexagram.name}
        <span className="ml-2 text-sm font-normal text-muted-foreground">第 {hexagram.number} 卦</span>
      </h3>
      <p className="text-sm text-muted-foreground">
        上{hexagram.upper}　下{hexagram.lower}
      </p>
      <HexagramFigure lines={lines} />
    </section>
  )
}

function plainLines(hexagram: Hexagram): LineSpec[] {
  return hexagram.lines.map((v) => ({ yang: v === 1, changing: false }))
}

const label = (r: HexRef) => hexagramByNumber(r.number)

export function ResultStep({
  result,
  dispatch,
}: {
  result: Result
  dispatch: (action: Action) => void
}) {
  const { chart, facts } = result
  const primary = label(chart.primary)
  const relating = chart.relating ? label(chart.relating) : null
  const changingText = chart.changing.length
    ? `變爻：${chart.changing.map((p) => `第 ${p} 爻`).join('、')}`
    : '六爻皆不變'

  return (
    <div className="flex flex-col gap-10">
      <div className="fade-seq flex flex-col gap-2 text-center" style={delay(0)}>
        <p className="text-sm text-muted-foreground">{changingText}</p>
      </div>

      <div className="grid grid-cols-1 gap-10 sm:grid-cols-2">
        <div className="fade-seq" style={delay(100)}>
          <HexagramBlock title="本卦" hexagram={primary} lines={chart.lines.map(specOf)} />
        </div>
        {relating && (
          <div className="fade-seq" style={delay(700)}>
            <HexagramBlock title="之卦" hexagram={relating} lines={plainLines(relating)} />
          </div>
        )}
      </div>

      <section className="fade-seq flex flex-col gap-6" style={delay(relating ? 1300 : 700)}>
        <h3 className="text-sm font-medium text-muted-foreground">原典斷語</h3>
        <ol className="flex flex-col gap-7">
          {facts.map((fact, i) => (
            <li key={fact.id} className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                {i === 0 && <Badge>主</Badge>}
                <span>{fact.source}</span>
                {fact.polarity && <Badge variant="outline">{fact.polarity}</Badge>}
              </div>
              <p
                className={
                  i === 0
                    ? 'font-serif text-xl leading-9 tracking-wide'
                    : 'font-serif text-lg leading-8 tracking-wide text-foreground/80'
                }
              >
                {fact.statement}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <Button
        type="button"
        variant="outline"
        className="h-11 min-h-11 text-base"
        onClick={() => dispatch({ type: 'reset' })}
      >
        再問一卦
      </Button>
    </div>
  )
}
