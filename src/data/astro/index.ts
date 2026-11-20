/**
 * William Lilly《Christian Astrology》(1659) 十二宮與七星性質原文。
 * 出處、版本、授權記在 lilly.json 的 meta 欄位（JSON 不能寫註解）。
 * 原文為英文，不改寫、不翻譯；LLM 層負責白話。
 */
import type { Fact, Topic } from '@/core/types'
import dataset from './lilly.json'
import type {
  AstroPlanetKey,
  LillyConsideration,
  LillyDataset,
  LillyHouse,
  LillyPlanet,
} from './types'

export type {
  AstroPlanetKey,
  LillyConsideration,
  LillyDataset,
  LillyHouse,
  LillyPlanet,
} from './types'

const data = dataset as unknown as LillyDataset

export const LILLY_META = data.meta
export const LILLY_HOUSES: readonly LillyHouse[] = data.houses
export const LILLY_PLANETS: readonly LillyPlanet[] = data.planets
export const LILLY_CONSIDERATIONS: readonly LillyConsideration[] = data.considerations

const AUTHOR_BOOK = 'William Lilly《Christian Astrology》'

const PLANET_ZH: Record<AstroPlanetKey, string> = {
  Sun: '太陽',
  Moon: '月亮',
  Mercury: '水星',
  Venus: '金星',
  Mars: '火星',
  Jupiter: '木星',
  Saturn: '土星',
}

const houseByNumber = new Map(LILLY_HOUSES.map((h) => [h.number, h]))
const planetById = new Map(LILLY_PLANETS.map((p) => [p.id, p]))
const considerationBySlug = new Map(LILLY_CONSIDERATIONS.map((c) => [c.slug, c]))

export function lillyHouse(n: number): LillyHouse {
  const h = houseByNumber.get(n)
  if (!h) throw new Error(`找不到第 ${n} 宮`)
  return h
}

export function lillyPlanet(id: AstroPlanetKey): LillyPlanet {
  const p = planetById.get(id)
  if (!p) throw new Error(`找不到行星 ${id}`)
  return p
}

export function lillyConsideration(slug: string): LillyConsideration | undefined {
  return considerationBySlug.get(slug)
}

export function houseFact(n: number, id: string, topic: Topic): Fact {
  return {
    id,
    statement: lillyHouse(n).statement,
    source: `${AUTHOR_BOOK}·Book I Chap. VII 十二宮·第 ${n} 宮`,
    polarity: null,
    topics: [topic],
  }
}

export function planetFact(planet: AstroPlanetKey, id: string, topic: Topic): Fact {
  const p = lillyPlanet(planet)
  return {
    id,
    statement: p.statement,
    source: `${AUTHOR_BOOK}·Book I Chap. ${p.chapter} ${PLANET_ZH[planet]}·Nature`,
    polarity: null,
    topics: [topic],
  }
}

/** 該條沒有可用原文時回 null（目前所有條文皆無）。 */
export function considerationFact(slug: string, id: string, topic: Topic): Fact | null {
  const c = lillyConsideration(slug)
  if (!c) return null
  return {
    id,
    statement: c.statement,
    source: `${AUTHOR_BOOK}·${c.chapter} Considerations before Judgment`,
    polarity: null,
    topics: [topic],
  }
}
