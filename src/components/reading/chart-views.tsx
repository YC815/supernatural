import type { ComponentType } from 'react'
import { HoraryChartView } from '@/components/horary/horary-chart'
import { IchingChartView } from '@/components/iching/iching-chart-view'
import { MeihuaChartView } from '@/components/meihua/meihua-chart'
import { NATAL_CHART_VIEWS } from '@/components/natal-charts'
import { QianChartView } from '@/components/qian/qian-result'
import { TarotChartView } from '@/components/tarot/tarot-result'
import type { EngineId } from '@/core/types'
import type { HoraryChart } from '@/engines/horary'
import type { IchingChart } from '@/engines/iching'
import type { MeihuaChart } from '@/engines/meihua'
import type { QianChart } from '@/engines/qian'
import type { TarotChart } from '@/engines/tarot'

export type ChartViewProps = { chart: unknown }

function Iching({ chart }: ChartViewProps) {
  return <IchingChartView chart={chart as IchingChart} />
}
function Meihua({ chart }: ChartViewProps) {
  return <MeihuaChartView chart={chart as MeihuaChart} />
}
function Tarot({ chart }: ChartViewProps) {
  return <TarotChartView chart={chart as TarotChart} />
}
function Qian({ chart }: ChartViewProps) {
  return <QianChartView chart={chart as QianChart} />
}
function Horary({ chart }: ChartViewProps) {
  return <HoraryChartView chart={chart as HoraryChart} />
}

/** engine → 盤面元件：看事五套加命盤四套。沒有登記的 engine 只顯示原典與解讀。 */
export const chartViewByEngine: Partial<Record<EngineId, ComponentType<ChartViewProps>>> = {
  iching: Iching,
  meihua: Meihua,
  tarot: Tarot,
  qian: Qian,
  horary: Horary,
  ...(NATAL_CHART_VIEWS as Partial<Record<EngineId, ComponentType<ChartViewProps>>>),
}
