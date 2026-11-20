/** 把 engine 跑成可存檔重現的 Reading。規格見 docs/design.md「架構」。 */

import { createRng } from '@/core/rng'
import type { Engine, EngineId, Focus, Reading } from '@/core/types'

export interface RunOptions {
  seed: string
  now: Date
  focus: Focus
}

export interface EngineJob<I = unknown, C = unknown> {
  engine: Engine<I, C>
  input: I
  chart?: C
}

export interface Failure {
  engine: EngineId
  error: string
}

export function engineSeed(seed: string, id: EngineId): string {
  return `${seed}:${id}`
}

export function runEngine<I, C>(job: EngineJob<I, C>, opts: RunOptions): Reading<I, C> {
  const { engine, input } = job
  const seed = engineSeed(opts.seed, engine.id)
  const chart = job.chart ?? engine.cast(input, { rng: createRng(seed), now: opts.now })
  const facts = engine.annotate(chart, opts.focus)
  return {
    engine: engine.id,
    version: engine.version,
    school: engine.school,
    input,
    seed,
    castAt: opts.now.toISOString(),
    chart,
    facts,
  }
}

function failureFromError(engine: EngineId, err: unknown): Failure {
  return { engine, error: err instanceof Error ? err.message : String(err) }
}

export function runAll(jobs: EngineJob[], opts: RunOptions): { readings: Reading[]; failures: Failure[] } {
  const readings: Reading[] = []
  const failures: Failure[] = []
  const pending: Reading[] = []

  for (const job of jobs) {
    try {
      pending.push(runEngine(job, opts))
    } catch (err) {
      failures.push(failureFromError(job.engine.id, err))
    }
  }

  const idOwners = collectIdOwners(pending)
  const badEngines = findEnginesWithDuplicateFacts(idOwners)

  for (const reading of pending) {
    if (badEngines.has(reading.engine)) {
      failures.push({ engine: reading.engine, error: 'fact id 重複' })
    } else {
      readings.push(reading)
    }
  }

  return { readings, failures }
}

function collectIdOwners(readings: Reading[]): Map<string, EngineId[]> {
  const owners = new Map<string, EngineId[]>()
  for (const reading of readings) {
    for (const fact of reading.facts) {
      const list = owners.get(fact.id) ?? []
      list.push(reading.engine)
      owners.set(fact.id, list)
    }
  }
  return owners
}

function findEnginesWithDuplicateFacts(idOwners: Map<string, EngineId[]>): Set<EngineId> {
  const bad = new Set<EngineId>()
  for (const list of idOwners.values()) {
    if (list.length > 1) {
      for (const id of list) bad.add(id)
    }
  }
  return bad
}

export function reannotate<I, C>(engine: Engine<I, C>, reading: Reading<I, C>, focus: Focus): Reading<I, C> {
  if (engine.version !== reading.version) {
    throw new Error(`版本不符：engine ${engine.version}，reading ${reading.version}`)
  }
  return { ...reading, facts: engine.annotate(reading.chart, focus) }
}
