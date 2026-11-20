import { Badge } from '@/components/ui/badge'
import { GRID_LABEL, GRID_ORDER, type NameChart } from '@/engines/name'

// 資料只有 level 字串（吉／凶等），沒有獨立吉凶欄位，故以文字判斷。
const levelVariant = (level: string) => (level.includes('凶') ? 'destructive' : 'outline')

function Characters({ chart }: { chart: NameChart }) {
  const chars = [...chart.surname, ...chart.given]
  return (
    <div className="flex flex-wrap justify-center gap-6 py-4">
      {chars.map((c, i) => (
        <div key={`${c.char}${i}`} className="flex flex-col items-center gap-1">
          <span className="font-serif text-6xl leading-none">{c.char}</span>
          <span className="text-sm tabular-nums text-muted-foreground">{c.strokes} 畫</span>
          {i < chart.surname.length && <span className="text-sm text-muted-foreground">姓</span>}
        </div>
      ))}
    </div>
  )
}

export function NameChartView({ chart }: { chart: NameChart }) {
  return (
    <div className="flex flex-col gap-8">
      <Characters chart={chart} />

      <section className="flex flex-col gap-2" aria-labelledby="name-wuge">
        <h3 id="name-wuge" className="text-sm text-muted-foreground">
          五格
        </h3>
        <dl className="divide-y divide-border rounded-sm border border-border">
          {GRID_ORDER.map((k) => (
            <div key={k} className="grid grid-cols-[4rem_1fr_3rem] items-baseline gap-2 px-4 py-2">
              <dt className="text-sm text-muted-foreground">{GRID_LABEL[k]}</dt>
              <dd className="font-serif text-lg tabular-nums">{chart.grids[k]}</dd>
              <dd className="text-sm">{chart.wuxing[k]}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="flex flex-col gap-2" aria-labelledby="name-sancai">
        <h3 id="name-sancai" className="text-sm text-muted-foreground">
          三才（天人地）
        </h3>
        <p className="flex items-center gap-3">
          <span className="font-serif text-3xl">{chart.sancai.combo}</span>
          <Badge variant={levelVariant(chart.sancai.level)} className="h-auto rounded-sm text-[13px]">{chart.sancai.level}</Badge>
        </p>
      </section>
    </div>
  )
}
