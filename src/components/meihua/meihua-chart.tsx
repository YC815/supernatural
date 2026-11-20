import { hexagramByNumber } from '@/data/iching'
import type { HexRef, MeihuaChart } from '@/engines/meihua'
import { HexagramFigure } from '@/components/iching/line-figure'
import type { LineSpec } from '@/components/iching/line-figure'

/** 動爻位置標記；其餘爻只畫陰陽。 */
function linesOf(ref: HexRef, moving: number | null): LineSpec[] {
  return hexagramByNumber(ref.number).lines.map((v, i) => ({
    yang: v === 1,
    changing: moving === i + 1,
  }))
}

function HexColumn({
  title,
  hex,
  moving,
  note,
}: {
  title: string
  hex: HexRef
  moving: number | null
  note: string
}) {
  const h = hexagramByNumber(hex.number)
  return (
    <figure className="flex flex-col items-center gap-2 text-center">
      <figcaption className="flex flex-col items-center gap-1">
        <span className="text-xs tracking-widest text-muted-foreground">{title}</span>
        <span className="text-4xl leading-none text-primary" aria-hidden>
          {h.symbol}
        </span>
        <span className="text-lg font-medium">{h.name}</span>
        <span className="text-xs text-muted-foreground">第 {h.number} 卦</span>
      </figcaption>
      <HexagramFigure lines={linesOf(hex, moving)} />
      <span className="min-h-5 text-xs text-muted-foreground">{note}</span>
    </figure>
  )
}

/** 動爻在下卦（1–3）→ 下卦為用、上卦為體；反之亦然。 */
function tiyongLabel(chart: MeihuaChart): { upper: string; lower: string } {
  const upperIsTi = chart.moving <= 3
  return upperIsTi
    ? { upper: `上卦 ${chart.upper}（體）`, lower: `下卦 ${chart.lower}（用）` }
    : { upper: `上卦 ${chart.upper}（用）`, lower: `下卦 ${chart.lower}（體）` }
}

function Relations({ chart }: { chart: MeihuaChart }) {
  return (
    <ul className="flex flex-wrap justify-center gap-2 text-xs">
      {chart.relations.map((r) => (
        <li
          key={r.scope}
          className="rounded-md border border-border/60 px-2 py-1 text-muted-foreground"
        >
          {r.scope} {r.other}：{r.relation}
        </li>
      ))}
    </ul>
  )
}

/** 梅花易數盤面：本卦、互卦、變卦並列，標動爻與體用。不含原典斷語。 */
export function MeihuaChartView({ chart }: { chart: MeihuaChart }) {
  const labels = tiyongLabel(chart)
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-1 text-center text-sm text-muted-foreground">
        <span>{chart.lunar}</span>
        <span>
          {labels.upper}　{labels.lower}
        </span>
        <span>
          體卦 {chart.ti}　用卦 {chart.yong}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-8 sm:grid-cols-3 sm:gap-4">
        <HexColumn title="本卦" hex={chart.primary} moving={chart.moving} note={`動爻：第 ${chart.moving} 爻`} />
        <HexColumn title="互卦" hex={chart.mutual} moving={null} note="二三四爻與三四五爻" />
        <HexColumn title="變卦" hex={chart.changed} moving={chart.moving} note={`第 ${chart.moving} 爻變後`} />
      </div>
      <Relations chart={chart} />
    </div>
  )
}
