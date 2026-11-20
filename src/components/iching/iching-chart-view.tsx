import { ArrowRight } from 'lucide-react'
import { hexagramByNumber } from '@/data/iching'
import type { Hexagram } from '@/data/iching'
import type { HexRef, IchingChart } from '@/engines/iching'
import { HexagramFigure, LineBar, specOf, trigramCaption, trigramOf } from './line-figure'
import type { LineSpec } from './line-figure'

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
      <span className="text-5xl leading-none text-foreground" aria-hidden>
        {hexagram.symbol}
      </span>
      <h3 className="font-serif text-xl font-semibold">{hexagram.name}</h3>
      <span className="text-sm text-muted-foreground">
        {title} · 第 {hexagram.number} 卦
      </span>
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
        <span aria-hidden className="flex justify-center pt-8 text-primary">
          <ArrowRight className="size-6" />
        </span>
        <HexagramTitle title="之卦" hexagram={relating} lines={after} />
      </div>
      <div className="grid grid-cols-[1fr_2.5rem_1fr] items-center gap-x-2 gap-y-2" aria-hidden>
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
      <span className={`flex justify-center text-primary ${spec.changing ? '' : 'invisible'}`}>
        <ArrowRight className="size-5" />
      </span>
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

/** 易經盤面：本卦（與之卦）、變爻說明。不含原典斷語。 */
export function IchingChartView({ chart }: { chart: IchingChart }) {
  const primary = label(chart.primary)
  const relating = chart.relating ? label(chart.relating) : null
  const primaryLines = chart.lines.map(specOf)
  const changingText = chart.changing.length
    ? `變爻：${chart.changing.map((p) => `第 ${p} 爻`).join('、')}`
    : '六爻皆不變'

  return (
    <div className="flex flex-col gap-8">
      <p className="text-center text-sm text-muted-foreground">{changingText}</p>
      {relating ? (
        <ChangeDiagram primary={primary} relating={relating} lines={primaryLines} />
      ) : (
        <SingleHexagram hexagram={primary} lines={primaryLines} />
      )}
    </div>
  )
}
