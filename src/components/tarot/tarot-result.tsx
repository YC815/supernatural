import { Badge } from '@/components/ui/badge'
import type { Fact } from '@/core/types'
import { cardById } from '@/data/tarot'
import { spreadPositions } from '@/engines/tarot'
import type { TarotChart } from '@/engines/tarot'
import { CardFace, sideLabel } from './card-face'

const delay = (ms: number) => ({ animationDelay: `${ms}ms` })

/** 牌陣盤面，不含原典斷語。 */
export function TarotChartView({ chart }: { chart: TarotChart }) {
  const labels = new Map(spreadPositions(chart.spread).map((p) => [p.key, p.labelZh]))
  return (
      <ol
        aria-label="牌陣"
        className="grid grid-cols-2 justify-items-center gap-x-3 gap-y-6 sm:grid-cols-3"
      >
        {chart.cards.map((c, i) => {
          const card = cardById(c.cardId)
          return (
            <li
              key={c.position}
              className="fade-seq flex flex-col items-center gap-2 text-center"
              style={delay(i * 90)}
            >
              <div className="aspect-[11/19] w-20">
                <CardFace cardId={c.cardId} reversed={c.reversed} />
              </div>
              <span className="text-sm text-muted-foreground">
                {i + 1}．{labels.get(c.position) ?? c.position}
              </span>
              <span className="text-sm">
                <span className="font-serif font-semibold">{card.nameZh}</span>
                <span className="ml-1 text-muted-foreground">{sideLabel(c.reversed)}</span>
                <span className="block text-sm text-muted-foreground">{card.nameEn}</span>
              </span>
            </li>
          )
        })}
      </ol>
  )
}

export function TarotResult({ chart, facts }: { chart: TarotChart; facts: Fact[] }) {
  return (
    <div className="flex flex-col gap-10">
      <TarotChartView chart={chart} />

      <section
        className="fade-seq flex flex-col gap-6"
        style={delay(chart.cards.length * 90 + 200)}
      >
        <h3 className="text-sm text-muted-foreground">原典斷語</h3>
        <ol className="flex flex-col gap-7">
          {facts.map((fact) => (
            <li key={fact.id} className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <span>{fact.source}</span>
                {fact.polarity && <Badge variant="outline" className="h-auto rounded-sm text-[13px]">{fact.polarity}</Badge>}
              </div>
              <p className="font-serif text-lg leading-8 tracking-wide text-foreground/90">
                {fact.statement}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
