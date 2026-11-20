import { Badge } from '@/components/ui/badge'
import type { Fact } from '@/core/types'
import { lotByNumber } from '@/data/qian'
import type { QianChart } from '@/engines/qian'

const delay = (ms: number) => ({ animationDelay: `${ms}ms` })

/** 籤號盤面，不含籤詩原文。 */
export function QianChartView({ chart }: { chart: QianChart }) {
  const lot = lotByNumber(chart.lot)
  const redraws = chart.draws.length - 1
  return (
      <section className="fade-seq flex flex-col items-center gap-3 text-center" style={delay(0)}>
        <h3 className="font-serif text-4xl font-semibold">第 {chart.lot} 籤</h3>
        <span className="text-sm text-muted-foreground">觀音一百籤</span>
        {lot?.grade && <Badge variant="outline" className="h-auto rounded-sm text-[13px]">{lot.grade}</Badge>}
        {lot?.story && <p className="text-sm text-muted-foreground">{lot.story}</p>}
        <p className="text-sm text-muted-foreground">
          請示 {chart.ask.length} 擲得聖筊
          {redraws > 0 ? `，重抽 ${redraws} 次` : ''}後定籤
        </p>
      </section>
  )
}

export function QianResult({ chart, facts }: { chart: QianChart; facts: Fact[] }) {
  return (
    <div className="flex flex-col gap-10">
      <QianChartView chart={chart} />

      <section className="fade-seq flex flex-col gap-6" style={delay(500)}>
        <h3 className="text-sm text-muted-foreground">籤詩與解曰</h3>
        <ol className="flex flex-col gap-7">
          {facts.map((fact, i) => (
            <li key={fact.id} className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                {i === 0 && <Badge className="h-auto rounded-sm text-[13px]">主</Badge>}
                <span>{fact.source}</span>
                {fact.polarity && <Badge variant="outline" className="h-auto rounded-sm text-[13px]">{fact.polarity}</Badge>}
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
    </div>
  )
}
