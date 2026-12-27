import type { Fact, Reading } from '@/core/types'
import type { Cited, NatalIntegration, PersonaCard, ShareCard, Stage1, Stage2 } from './schemas'

/** 回傳不存在於 facts 的 factId（去重，保持出現順序）。 */
export function validateStage1(output: Stage1, facts: Fact[]): string[] {
  const known = new Set(facts.map((f) => f.id))
  const bad = output.points
    .flatMap((p) => p.factIds)
    .filter((id) => !known.has(id))
  return [...new Set(bad)]
}

/** 回傳沒被任何 point 引用的 fact id（依 facts 順序）。單套解讀必須把每筆斷語都用上。 */
export function uncoveredFacts(output: Stage1, facts: Fact[]): string[] {
  const cited = new Set(output.points.flatMap((p) => p.factIds))
  return facts.map((f) => f.id).filter((id) => !cited.has(id))
}

type Ref = { engine: string; factIds: string[] }

/** 每個引用的 factId 必須存在，且屬於所標的 engine。 */
function validateRefs(refs: Ref[], readings: Reading[]): string[] {
  const byEngine = new Map<string, Set<string>>(readings.map((r) => [r.engine, new Set(r.facts.map((f) => f.id))]))
  const bad = refs.flatMap(({ engine, factIds }) => factIds.filter((id) => !byEngine.get(engine)?.has(id)))
  return [...new Set(bad)]
}

const citedRefs = (items: Cited[]): Ref[] => items.flatMap((c) => c.citations)
const conflictRefs = (items: Stage2['conflicts']): Ref[] => items.flatMap((c) => c.sides)

/** 階段 2：factId 必須存在，且屬於所標的 engine。 */
export function validateStage2(output: Stage2, readings: Reading[]): string[] {
  return validateRefs(
    [...citedRefs([...output.consensus, ...output.answer, ...output.advice]), ...conflictRefs(output.conflicts)],
    readings,
  )
}

/** 看人總整合：同階段 2 的規則。 */
export function validateNatalIntegration(output: NatalIntegration, readings: Reading[]): string[] {
  return validateRefs(
    [
      ...citedRefs([...output.portrait, ...output.topics, ...output.consensus, ...output.advice]),
      ...conflictRefs(output.conflicts),
    ],
    readings,
  )
}

/** 分享卡：同階段 2 的規則。 */
export function validateShareCard(output: ShareCard, readings: Reading[]): string[] {
  return validateRefs(citedRefs([...output.points, output.advice]), readings)
}

/** 人物卡：同階段 2 的規則。 */
export function validatePersonaCard(output: PersonaCard, readings: Reading[]): string[] {
  return validateRefs(citedRefs([...output.traits, output.advice]), readings)
}
