import type { Fact, Reading } from '@/core/types'
import type { Stage1, Stage2 } from './schemas'

/** 回傳不存在於 facts 的 factId（去重，保持出現順序）。 */
export function validateStage1(output: Stage1, facts: Fact[]): string[] {
  const known = new Set(facts.map((f) => f.id))
  const bad = output.points
    .flatMap((p) => p.factIds)
    .filter((id) => !known.has(id))
  return [...new Set(bad)]
}

/** 階段 2：factId 必須存在，且屬於所標的 engine。 */
export function validateStage2(output: Stage2, readings: Reading[]): string[] {
  const byEngine = new Map(
    readings.map((r) => [r.engine, new Set(r.facts.map((f) => f.id))]),
  )
  const refs = [
    ...[...output.consensus, ...output.answer, ...output.advice].flatMap((c) =>
      c.citations.map((x) => ({ engine: x.engine, ids: x.factIds })),
    ),
    ...output.conflicts.flatMap((c) =>
      c.sides.map((s) => ({ engine: s.engine, ids: s.factIds })),
    ),
  ]
  const bad = refs.flatMap(({ engine, ids }) =>
    ids.filter((id) => !byEngine.get(engine)?.has(id)),
  )
  return [...new Set(bad)]
}
