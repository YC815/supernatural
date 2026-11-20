import {
  SIGN_RULER,
  TOPIC_HOUSE,
  computeChart,
  signOf,
  type AstroChart,
  type Aspect,
  type MoonAspect,
  type PlanetId,
} from '@/core/astro'
import type { Engine, Fact, Focus, QuestionInput } from '@/core/types'
import { considerationFact, houseFact, planetFact } from '@/data/astro'

/** 「判斷前考量」的 slug。條文原文依 `src/data/astro` 的 considerations 查表。 */
export type ConsiderationSlug =
  | 'ascendant-early-late'
  | 'moon-void-of-course'
  | 'moon-via-combusta'
  | 'saturn-in-1st-or-7th'

export interface Consideration {
  slug: ConsiderationSlug
  /** 程式標籤（非原典），供除錯與 UI 顯示 */
  label: string
}

export interface HoraryChart {
  /** 提問瞬間（UTC ISO） */
  askedAt: string
  topic: QuestionInput['topic']
  /** 問題宮 1–12 */
  questionHouse: number
  /** 問卜者徵象星：1 宮宮主 */
  querent: PlanetId
  /** 所問事徵象星：問題宮宮主；問題宮為 1 時與 querent 同星 */
  quesited: PlanetId
  /** 兩徵象星之間的相位；同一顆星或無相位為 null */
  significatorAspect: Aspect | null
  /** 月亮離開目前星座前或之後的下一個入相位 */
  moonNextAspect: MoonAspect | null
  considerations: Consideration[]
  /** 完整星盤（宮制、行星、相位、尊貴） */
  chart: AstroChart
}

/** 上升點在座內 0–3° 或 27–30°。Lilly：0、1、2 度，及 27、28、29 度上升。 */
const EARLY_LIMIT = 3
const LATE_LIMIT = 27
/** 燃燒之路：15° 天秤（195°）至 15° 天蠍（225°）。 */
const VIA_COMBUSTA: readonly [number, number] = [195, 225]

function considerationsOf(chart: AstroChart): Consideration[] {
  const found: Consideration[] = []
  if (chart.asc.degree < EARLY_LIMIT || chart.asc.degree >= LATE_LIMIT) {
    found.push({ slug: 'ascendant-early-late', label: '上升點在星座的 0–3° 或 27–30°' })
  }
  if (chart.voidOfCourse) {
    found.push({ slug: 'moon-void-of-course', label: '月亮空亡' })
  }
  const moon = chart.bodies.Moon.longitude
  if (moon >= VIA_COMBUSTA[0] && moon <= VIA_COMBUSTA[1]) {
    found.push({ slug: 'moon-via-combusta', label: '月亮在燃燒之路（15° 天秤至 15° 天蠍）' })
  }
  const saturnHouse = chart.bodies.Saturn.house
  if (saturnHouse === 1 || saturnHouse === 7) {
    found.push({ slug: 'saturn-in-1st-or-7th', label: `土星在 ${saturnHouse} 宮` })
  }
  return found
}

function significatorAspect(chart: AstroChart, a: PlanetId, b: PlanetId): Aspect | null {
  if (a === b) return null
  const between = chart.aspects.filter(
    (x) => (x.a === a && x.b === b) || (x.a === b && x.b === a),
  )
  if (between.length === 0) return null
  return between.reduce((best, x) => (x.orb < best.orb ? x : best))
}

function cast(input: QuestionInput): HoraryChart {
  const chart = computeChart(new Date(input.askedAt), input.latitude, input.longitude)
  const questionHouse = TOPIC_HOUSE[input.topic]
  const querent = SIGN_RULER[signOf(chart.cusps[0])]
  const quesited = SIGN_RULER[signOf(chart.cusps[questionHouse - 1])]

  return {
    askedAt: chart.instant,
    topic: input.topic,
    questionHouse,
    querent,
    quesited,
    significatorAspect: significatorAspect(chart, querent, quesited),
    moonNextAspect: chart.moonNextAspect,
    considerations: considerationsOf(chart),
    chart,
  }
}

function annotate(chart: HoraryChart, focus: Focus): Fact[] {
  const facts: Fact[] = [houseFact(chart.questionHouse, `horary.house.${chart.questionHouse}`, focus.topic)]
  facts.push(planetFact(chart.querent, `horary.significator.querent.${chart.querent}`, focus.topic))
  facts.push(planetFact(chart.quesited, `horary.significator.quesited.${chart.quesited}`, focus.topic))
  for (const c of chart.considerations) {
    const fact = considerationFact(c.slug, `horary.consideration.${c.slug}`, focus.topic)
    if (fact) facts.push(fact)
  }
  return facts
}

export const horary: Engine<QuestionInput, HoraryChart> = {
  id: 'horary',
  kind: 'divination',
  version: '1.0.0',
  school: {
    zodiac: 'tropical',
    houses: 'Regiomontanus',
    planets: '古典七星＋北交點',
    orbs: 'Lilly moiety',
    text: 'William Lilly《Christian Astrology》(1659)',
  },
  cast,
  annotate,
}
