import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { hexagramByNumber } from '@/data/iching'
import type { Hexagram } from '@/data/iching'
import type { HexRef } from '@/engines/iching'
import { HexagramFigure, LineBar, specOf, trigramCaption, trigramOf } from './line-figure'
import type { LineSpec } from './line-figure'
import type { Action, Result } from './state'

const delay = (ms: number) => ({ animationDelay: `${ms}ms` })

const NO_MARK = { changing: false }

function plainLines(hexagram: Hexagram): LineSpec[] {
  return hexagram.lines.map((v) => ({ yang: v === 1, ...NO_MARK }))
}

function captionOf(hexagram: Hexagram, lines: LineSpec[]): string {
  const upper = trigramOf(lines.slice(3))
  const lower = trigramOf(lines.slice(0, 3))
  return upper && lower ? trigramCaption(upper, lower, hexagram.name) : ''
}

function HexagramTitle({ title, hexagram, lines }: { title: string; hexagram: Hexagram; lines: LineSpec[] }) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <span className="text-xs tracking-widest text-muted-foreground">{title}</span>
      <span className="text-5xl leading-none text-primary" aria-hidden>
        {hexagram.symbol}
      </span>
      <h3 className="text-xl font-medium">{hexagram.name}</h3>
      <span className="text-xs text-muted-foreground">第 {hexagram.number} 卦</span>
      <span className="text-sm">{captionOf(hexagram, lines)}</span>
    </div>
  )
}

/** 本卦與之卦並排，中間以箭頭標出哪幾爻在變。 */
function ChangeDiagram({
  primary,
  relating,
  lines,
}: {
  primary: Hexagram
  relating: Hexagram
  lines: LineSpec[]
}) {
  const after = plainLines(relating)
  const rows = lines.map((spec, index) => ({ spec, index })).reverse()
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <div className="grid grid-cols-[1fr_2.5rem_1fr] items-start gap-2">
        <HexagramTitle title="本卦" hexagram={primary} lines={lines} />
        <span aria-hidden className="pt-8 text-center text-2xl text-primary">
          →
        </span>
        <HexagramTitle title="之卦" hexagram={relating} lines={after} />
      </div>
      <div className="grid grid-cols-[1fr_2.5rem_1fr] items-center gap-x-2 gap-y-1" aria-hidden>
        {rows.map(({ spec, index }) => (
          <ChangeRow key={index} spec={spec} next={after[index]} />
        ))}
      </div>
    </div>
  )
}

function ChangeRow({ spec, next }: { spec: LineSpec; next: LineSpec }) {
  return (
    <>
      <LineBar spec={spec} />
      <span className={`text-center text-lg text-primary ${spec.changing ? '' : 'invisible'}`}>→</span>
      <LineBar spec={next} />
    </>
  )
}

function SingleHexagram({ hexagram, lines }: { hexagram: Hexagram; lines: LineSpec[] }) {
  return (
    <div className="flex flex-col items-center gap-6">
      <HexagramTitle title="本卦" hexagram={hexagram} lines={lines} />
      <HexagramFigure lines={lines} />
    </div>
  )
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
  const primaryLines = chart.lines.map(specOf)
  const changingText = chart.changing.length
    ? `變爻：${chart.changing.map((p) => `第 ${p} 爻`).join('、')}`
    : '六爻皆不變'

  return (
    <div className="flex flex-col gap-10">
      <div className="fade-seq flex flex-col gap-2 text-center" style={delay(0)}>
        <p className="text-sm text-muted-foreground">{changingText}</p>
      </div>

      <div className="fade-seq" style={delay(100)}>
        {relating ? (
          <ChangeDiagram primary={primary} relating={relating} lines={primaryLines} />
        ) : (
          <SingleHexagram hexagram={primary} lines={primaryLines} />
        )}
      </div>

      <section className="fade-seq flex flex-col gap-6" style={delay(500)}>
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
