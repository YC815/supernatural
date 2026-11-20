import { ArrowRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { NumerologyChart } from '@/engines/numerology'

const MASTER = new Set([11, 22])

/** 化簡過程：1990-05-17 → 1+9+9+0+0+5+1+7 = 32 → 5 */
function ReductionPath({ chart }: { chart: NumerologyChart }) {
  const digits = Array.from(chart.date.replaceAll('-', '')).join('+')
  const [sum, ...rest] = chart.steps
  return (
    <p className="font-serif text-lg leading-8 tabular-nums">
      <span>{chart.date}</span>
      <ArrowRight aria-hidden className="mx-2 inline size-4 text-muted-foreground" />
      <span className="text-muted-foreground">{digits} =</span> <span>{sum}</span>
      {rest.map((n) => (
        <span key={n}>
          <ArrowRight aria-hidden className="mx-2 inline size-4 text-muted-foreground" />
          <span>{n}</span>
        </span>
      ))}
    </p>
  )
}

export function NumerologyChartView({ chart }: { chart: NumerologyChart }) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col items-center gap-2 py-4">
        <span className="text-sm text-muted-foreground">生命靈數</span>
        <span className="font-serif text-8xl leading-none tabular-nums" aria-label={`生命靈數 ${chart.lifePath}`}>
          {chart.lifePath}
        </span>
        {MASTER.has(chart.lifePath) && <Badge variant="outline" className="h-auto rounded-sm text-[13px]">主數</Badge>}
      </div>

      <section className="flex flex-col gap-2" aria-labelledby="numerology-steps">
        <h3 id="numerology-steps" className="text-sm text-muted-foreground">
          化簡過程
        </h3>
        <ReductionPath chart={chart} />
      </section>

      <section className="flex flex-col gap-1" aria-labelledby="numerology-birthday">
        <h3 id="numerology-birthday" className="text-sm text-muted-foreground">
          生日數
        </h3>
        <p className="font-serif text-3xl tabular-nums">{chart.birthday}</p>
      </section>
    </div>
  )
}
