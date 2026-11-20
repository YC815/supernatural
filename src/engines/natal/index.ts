import {
  PLANETS,
  SIGN_RULER,
  TOPIC_HOUSE,
  computeChart,
  signOf,
  type AnglePoint,
  type Aspect,
  type BodyPosition,
  type HouseSystem,
  type PlanetId,
  type PointId,
} from '@/core/astro'
import type { BirthInput, Engine, Fact, Focus } from '@/core/types'
import { houseFact, planetFact } from '@/data/astro'

export type NatalBody = Omit<BodyPosition, 'house'> & {
  /** 時辰不詳時為 null */
  house: number | null
}

export interface NatalChart {
  /** 出生瞬間（UTC ISO） */
  instant: string
  latitude: number
  longitude: number
  timeKnown: boolean
  /** 時辰不詳時為 null */
  houseSystem: HouseSystem | null
  asc: AnglePoint | null
  mc: AnglePoint | null
  /** 十二宮頭黃經，cusps[0] = 1 宮頭；時辰不詳為 null */
  cusps: number[] | null
  bodies: Record<PointId, NatalBody>
  aspects: Aspect[]
}

function cast(input: BirthInput): NatalChart {
  const chart = computeChart(new Date(input.instant), input.latitude, input.longitude)
  const known = input.timeKnown

  const bodies = {} as Record<PointId, NatalBody>
  for (const id of Object.keys(chart.bodies) as PointId[]) {
    const b = chart.bodies[id]
    bodies[id] = { ...b, house: known ? b.house : null }
  }

  return {
    instant: chart.instant,
    latitude: input.latitude,
    longitude: input.longitude,
    timeKnown: known,
    houseSystem: known ? chart.houseSystem : null,
    asc: known ? chart.asc : null,
    mc: known ? chart.mc : null,
    cusps: known ? chart.cusps : null,
    bodies,
    aspects: chart.aspects,
  }
}

/** 該宮的斷語：宮義、宮內行星、宮主星。 */
function houseFacts(chart: NatalChart, n: number, topic: Focus['topic'], seen: Set<PlanetId>): Fact[] {
  const facts: Fact[] = [houseFact(n, `natal.house.${n}`, topic)]
  for (const p of PLANETS) {
    if (chart.bodies[p].house !== n) continue
    facts.push(planetFact(p, `natal.house.${n}.planet.${p}`, topic))
    seen.add(p)
  }
  const cusp = chart.cusps![n - 1]
  const ruler = SIGN_RULER[signOf(cusp)]
  if (!seen.has(ruler)) {
    facts.push(planetFact(ruler, `natal.house.${n}.ruler.${ruler}`, topic))
    seen.add(ruler)
  }
  return facts
}

function annotate(chart: NatalChart, focus: Focus): Fact[] {
  const seen = new Set<PlanetId>()
  const facts: Fact[] = []
  if (chart.timeKnown && chart.cusps) {
    facts.push(...houseFacts(chart, TOPIC_HOUSE[focus.topic], focus.topic, seen))
  }
  for (const lum of ['Sun', 'Moon'] as const) {
    if (seen.has(lum)) continue
    facts.push(planetFact(lum, `natal.luminary.${lum}`, focus.topic))
    seen.add(lum)
  }
  return facts
}

export const natal: Engine<BirthInput, NatalChart> = {
  id: 'natal',
  kind: 'natal',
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
