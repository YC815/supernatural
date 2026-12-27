/** CLI 的起盤與引用驗證：純函式，不讀寫檔案、不取現在時間。 */

import { normalizeBirth, type RawBirth } from '@/core/time'
import type { Engine, EngineKind, Focus, QuestionInput, Reading } from '@/core/types'
import { findCity, searchCities, type City } from '@/data/cities'
import { divinationInput, runAll, type Failure } from '@/orchestrator'
import { DIVINATION_ENGINES, NATAL_ENGINES, engineById } from '@/orchestrator/registry'

export interface Place {
  latitude: number
  longitude: number
  timezone: string
}

export function resolveCity(name: string): City {
  const city = findCity(name)
  if (city) return city
  const near = searchCities(name).slice(0, 5).map((c) => c.name)
  const hint = near.length > 0 ? `，相近：${near.join('、')}` : '，請改用 --lat --lon --tz'
  throw new Error(`城市表裡沒有「${name}」${hint}`)
}

/** 'all' 取該類全部；否則逗號分隔的 id，每個都要存在且屬於該類。 */
export function selectEngines(spec: string, kind: EngineKind): Engine<unknown, unknown>[] {
  const pool = kind === 'natal' ? NATAL_ENGINES : DIVINATION_ENGINES
  if (spec === 'all') return pool
  return spec.split(',').map((raw) => {
    const id = raw.trim()
    const engine = engineById(id)
    if (!engine) throw new Error(`沒有這個 engine：${id}（用 list 查）`)
    if (engine.kind !== kind) throw new Error(`${id} 是${kindLabel(engine.kind)}，不能用在${kindLabel(kind)}`)
    return engine
  })
}

function kindLabel(kind: EngineKind): string {
  return kind === 'natal' ? '看人（natal）' : '看事（ask）'
}

export interface CastResult {
  seed: string
  focus: Focus
  readings: Reading[]
  failures: Failure[]
}

export interface CastOptions {
  seed: string
  now: Date
  focus: Focus
}

export function castNatal(engines: Engine<unknown, unknown>[], raw: RawBirth, opts: CastOptions): CastResult {
  const birth = normalizeBirth(raw)
  const { readings, failures } = runAll(
    engines.map((engine) => ({ engine, input: birth })),
    opts,
  )
  return { seed: opts.seed, focus: opts.focus, readings, failures }
}

export function castDivination(
  engines: Engine<unknown, unknown>[],
  question: QuestionInput,
  overrides: Record<string, unknown>,
  opts: CastOptions,
): CastResult {
  const { readings, failures } = runAll(
    engines.map((engine) => ({ engine, input: divinationInput(engine.id, question, overrides[engine.id]) })),
    opts,
  )
  return { seed: opts.seed, focus: opts.focus, readings, failures }
}

export interface VerifyResult {
  ok: boolean
  /** 引用了但盤裡沒有的 id */
  missing: string[]
  /** 盤裡有但沒被引用的 id */
  unused: string[]
}

export function verifyCitations(readings: Reading[], cited: string[]): VerifyResult {
  const known = new Set(readings.flatMap((r) => r.facts.map((f) => f.id)))
  const citedSet = new Set(cited)
  const missing = [...citedSet].filter((id) => !known.has(id))
  const unused = [...known].filter((id) => !citedSet.has(id))
  return { ok: missing.length === 0 && citedSet.size > 0, missing, unused }
}
