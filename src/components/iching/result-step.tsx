import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { IchingChartView } from './iching-chart-view'
import type { Action, Result } from './state'

const delay = (ms: number) => ({ animationDelay: `${ms}ms` })

export function ResultStep({
  result,
  dispatch,
}: {
  result: Result
  dispatch: (action: Action) => void
}) {
  const { chart, facts } = result
  return (
    <div className="flex flex-col gap-10">
      <div className="fade-seq" style={delay(0)}>
        <IchingChartView chart={chart} />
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
