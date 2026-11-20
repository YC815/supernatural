import { createElement, type ComponentType, type ReactNode } from 'react'
import type { EngineId } from '@/core/types'
import { BaziChartView } from './bazi/bazi-chart'
import { NameChartView } from './name/name-chart'
import { NatalChartView } from './natal/natal-chart'
import { NumerologyChartView } from './numerology/numerology-chart'
import { ZiweiChartView } from './ziwei/ziwei-chart'

/**
 * engine → 盤面元件。props 統一為 `{ chart }`；
 * 型別寫成 `chart: never`，讓各元件保有自己的 chart 型別、對照表仍能放進同一個 Record。
 * 問事結果頁用 `renderNatalChart(reading.engine, reading.chart)` 一行接上。
 */
export const NATAL_CHART_VIEWS: Partial<Record<EngineId, ComponentType<{ chart: never }>>> = {
  bazi: BaziChartView,
  ziwei: ZiweiChartView,
  natal: NatalChartView,
  numerology: NumerologyChartView,
  name: NameChartView,
}

/** 沒有對應盤面元件的 engine 回傳 null。chart 來自 engine 本身排的盤，型別由呼叫端保證。 */
export function renderNatalChart(engine: EngineId, chart: unknown): ReactNode {
  const View = NATAL_CHART_VIEWS[engine]
  return View ? createElement(View, { chart: chart as never }) : null
}
