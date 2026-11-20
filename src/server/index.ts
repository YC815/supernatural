/**
 * 服務層：純函式，依賴由 deps 注入，方便測試。
 * 所有 LLM 呼叫都經由 src/llm，不在此處寫 prompt。
 */

import type { LanguageModel } from 'ai'
import type { ModelMessage } from 'ai'
import type { BirthInput, EngineId, Focus, QuestionInput, Reading } from '@/core/types'
import {
  addFollowup,
  createDivination,
  createProfile,
  deleteDivination,
  deleteProfile,
  getDivination,
  getProfile,
  listDivinations,
  listNatalReadingsByProfile,
  listProfiles,
  setDivinationIntegration,
  setDivinationInterpretation,
  setNatalInterpretation,
  updateProfile,
  upsertNatalReading,
  type Db,
  type DivinationWithFollowups,
  type NewProfile,
  type ProfileRow,
} from '@/db'
import { engineById, DIVINATION_ENGINES, NATAL_ENGINES } from '@/orchestrator/registry'
import { reannotate, runAll, type EngineJob, type Failure } from '@/orchestrator'
import {
  followUp,
  integrate,
  interpretReading,
  understandQuestion,
} from '@/llm/stages'
import { engineIdSchema, type Stage0, type Stage1, type Stage2 } from '@/llm/schemas'

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'NotFoundError'
  }
}

export class BadRequestError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BadRequestError'
  }
}

export interface Deps {
  db: Db
  model?: LanguageModel
  now?: () => Date
}

function getNow(deps: Deps): Date {
  return deps.now?.() ?? new Date()
}

function assertProfileId(db: Db, profileId: string | undefined): ProfileRow | undefined {
  if (profileId === undefined) return undefined
  const profile = getProfile(db, profileId)
  if (!profile) throw new NotFoundError(`找不到個人檔案：${profileId}`)
  return profile
}

function assertDivination(db: Db, id: string): DivinationWithFollowups {
  const divination = getDivination(db, id)
  if (!divination) throw new NotFoundError(`找不到占卜紀錄：${id}`)
  return divination
}

function assertEngine(engineId: string): EngineId {
  const parsed = engineIdSchema.safeParse(engineId)
  if (!parsed.success) throw new BadRequestError(`不支援的 engine：${engineId}`)
  return parsed.data
}

type Ritual = { input?: unknown; chart?: unknown; clickTimes?: number[] }
export type Rituals = Partial<Record<EngineId, Ritual>>

/** 儀式 engine 沒帶 input 時的預設；不在表內的 engine（梅花、卜卦占星）用提問資料起盤。 */
const DEFAULT_RITUAL_INPUT: Partial<Record<EngineId, unknown>> = {
  iching: {},
  tarot: { spread: 'celtic-cross' },
  qian: {},
}

/** 只把可重現所需的 clickTimes 存進 db 的 ritual 欄位。 */
export function ritualRecord(rituals: Rituals | undefined): Record<string, { clickTimes: number[] }> | undefined {
  if (!rituals) return undefined
  const entries = Object.entries(rituals).map(([id, r]) => [id, { clickTimes: r?.clickTimes ?? [] }] as const)
  return entries.length > 0 ? Object.fromEntries(entries) : undefined
}

function buildDivinationInput(engineId: EngineId, question: QuestionInput, ritual?: Ritual): unknown {
  return ritual?.input ?? DEFAULT_RITUAL_INPUT[engineId] ?? question
}

function buildDivinationJobs(question: QuestionInput, rituals: Rituals = {}): EngineJob[] {
  return DIVINATION_ENGINES.map((engine) => ({
    engine,
    input: buildDivinationInput(engine.id, question, rituals[engine.id]),
    chart: rituals[engine.id]?.chart,
  }))
}

function defaultBirthQuestion(birth: BirthInput): QuestionInput {
  return {
    text: '整體命盤解讀',
    topic: '其他',
    timeframe: '不限',
    askedAt: new Date().toISOString(),
    latitude: birth.latitude,
    longitude: birth.longitude,
    timezone: birth.timezone,
  }
}

function appendFailure(failures: Failure[], engine: EngineId, err: unknown) {
  failures.push({ engine, error: err instanceof Error ? err.message : String(err) })
}

/** 階段 0：問題理解。 */
export async function askQuestion(deps: Deps, { text }: { text: string }): Promise<Stage0> {
  return understandQuestion(text, { model: deps.model })
}

export interface CreateDivinationSessionInput {
  question: QuestionInput
  focus: Focus
  seed: string
  profileId?: string
  place?: { latitude: number; longitude: number; timezone: string }
  rituals?: Rituals
  understanding?: Stage0
}

export interface CreateDivinationSessionOutput {
  id: string
  readings: Reading[]
  failures: Failure[]
}

/** 建立一次占卜：跑看事 engine，有需要時帶入命盤並重新標註。 */
export function createDivinationSession(
  deps: Deps,
  input: CreateDivinationSessionInput,
): CreateDivinationSessionOutput {
  const { question, focus, seed, profileId, rituals } = input
  const profile = assertProfileId(deps.db, profileId)

  const jobs = buildDivinationJobs(question, rituals)
  const { readings, failures } = runAll(jobs, { seed, now: getNow(deps), focus })

  if (profile) {
    const birth = canonical(profile.birth)
    const natalRows = listNatalReadingsByProfile(deps.db, profile.id)
    for (const row of natalRows) {
      const engine = engineById(row.engine)
      if (!engine || engine.kind !== 'natal') continue
      // 出生資料改過後留下的舊盤（例如改成時辰不詳後的紫微）不帶入
      if (canonical(row.reading.input) !== birth) continue
      try {
        readings.push(reannotate(engine, row.reading, focus))
      } catch (err) {
        appendFailure(failures, row.engine as EngineId, err)
      }
    }
  }

  const row = createDivination(deps.db, {
    profileId: profileId ?? null,
    question,
    seed,
    readings,
    failures,
    understanding: input.understanding,
    ritual: ritualRecord(rituals),
  })

  return { id: row.id, readings, failures }
}

/** 對單一套術數做階段 1 解讀並存檔。 */
export async function interpretDivination(
  deps: Deps,
  { id, engine }: { id: string; engine: string },
): Promise<Stage1> {
  const engineId = assertEngine(engine)
  const divination = assertDivination(deps.db, id)
  const reading = divination.readings.find((r) => r.engine === engineId)
  if (!reading) throw new NotFoundError(`占卜紀錄中沒有 ${engineId} 的盤`)

  const stage1 = await interpretReading(divination.question, reading, {
    model: deps.model,
    safetyFlag: (divination.understanding as Stage0 | undefined)?.safetyFlag,
  })
  setDivinationInterpretation(deps.db, id, engineId, stage1)
  return stage1
}

function isDivinationReading(reading: Reading): boolean {
  return engineById(reading.engine)?.kind === 'divination'
}

/** 階段 2：總整合。需要所有看事 engine 都已完成階段 1。 */
export async function integrateDivination(deps: Deps, { id }: { id: string }): Promise<Stage2> {
  const divination = assertDivination(deps.db, id)
  const targetReadings = divination.readings.filter(isDivinationReading)
  const interpretations = (divination.interpretations ?? {}) as Record<string, Stage1>

  const missing = targetReadings
    .map((r) => r.engine)
    .filter((engineId) => interpretations[engineId] === undefined)
  if (missing.length > 0) {
    throw new BadRequestError(`尚未完成解讀的 engine：${missing.join('、')}`)
  }

  const stage1Results: Record<string, Stage1> = {}
  for (const reading of targetReadings) {
    stage1Results[reading.engine] = interpretations[reading.engine]
  }

  const stage2 = await integrate(divination.question, targetReadings, stage1Results, {
    model: deps.model,
    safetyFlag: (divination.understanding as Stage0 | undefined)?.safetyFlag,
  })
  setDivinationIntegration(deps.db, id, stage2)
  return stage2
}

function followupMessages(followups: { role: 'user' | 'assistant'; content: string }[], message: string): ModelMessage[] {
  const history: ModelMessage[] = followups.map((f) => ({ role: f.role, content: f.content }))
  return [...history, { role: 'user', content: message }]
}

/** 階段 3：追問。回傳 streamText 結果；串流結束時寫入問答紀錄。 */
export function followUpDivination(
  deps: Deps,
  { id, message }: { id: string; message: string },
) {
  const divination = assertDivination(deps.db, id)
  if (!divination.integration) {
    throw new BadRequestError('尚未完成總整合，無法追問')
  }

  const messages = followupMessages(divination.followups, message)
  const safetyFlag = (divination.understanding as Stage0 | undefined)?.safetyFlag

  const result = followUp(
    divination.question,
    divination.readings,
    divination.integration as Stage2,
    messages,
    {
      model: deps.model,
      safetyFlag,
      onFinish: async (event) => {
        addFollowup(deps.db, id, 'assistant', event.text)
      },
    },
  )
  // LLM 沒設定時 followUp 會直接丟錯；成功建立串流後才存使用者訊息，避免留下沒有回答的提問。
  addFollowup(deps.db, id, 'user', message)
  return result
}

export interface CastNatalOutput {
  readings: Reading[]
  failures: Failure[]
}

type NatalEngine = (typeof NATAL_ENGINES)[number]

/** 排指定的看人 engine 並存檔；個別失敗進 failures。 */
function castEngines(deps: Deps, profileId: string, birth: BirthInput, engines: NatalEngine[]): CastNatalOutput {
  const jobs: EngineJob[] = engines.map((engine) => ({ engine, input: birth }))
  const { readings, failures } = runAll(jobs, {
    seed: profileId,
    now: getNow(deps),
    focus: { topic: '其他', timeframe: '不限' },
  })

  for (const reading of readings) {
    upsertNatalReading(deps.db, {
      profileId,
      engine: reading.engine,
      version: reading.version,
      reading,
    })
  }

  return { readings, failures }
}

/** 對個人檔案排所有看人 engine；個別失敗進 failures。 */
export function castNatal(deps: Deps, { profileId }: { profileId: string }): CastNatalOutput {
  const profile = assertProfileId(deps.db, profileId)
  if (!profile) throw new NotFoundError(`找不到個人檔案：${profileId}`)
  return castEngines(deps, profileId, profile.birth, NATAL_ENGINES)
}

export interface NatalReadingState {
  reading: Reading
  interpretation: Stage1 | null
}

export interface NatalState {
  readings: NatalReadingState[]
  failures: Failure[]
}

/** key 順序不同也視為相同。 */
function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))
      : v,
  )
}

/**
 * 讀已存的命盤與解讀。版本或出生資料與現況不符的盤視為過期，連同缺的盤一起重排
 * （重排會清掉舊解讀）；排不出來的進 failures。
 */
export function getNatalState(deps: Deps, { profileId }: { profileId: string }): NatalState {
  const profile = assertProfileId(deps.db, profileId)
  if (!profile) throw new NotFoundError(`找不到個人檔案：${profileId}`)

  const birth = canonical(profile.birth)
  const rows = listNatalReadingsByProfile(deps.db, profileId)
  const states = new Map<string, NatalReadingState>()
  const stale: NatalEngine[] = []
  for (const engine of NATAL_ENGINES) {
    const row = rows.find((r) => r.engine === engine.id && r.version === engine.version)
    if (row && canonical(row.reading.input) === birth) {
      states.set(engine.id, { reading: row.reading, interpretation: (row.interpretation as Stage1 | null) ?? null })
    } else {
      stale.push(engine)
    }
  }

  const failures: Failure[] = []
  if (stale.length > 0) {
    const cast = castEngines(deps, profileId, profile.birth, stale)
    failures.push(...cast.failures)
    for (const reading of cast.readings) states.set(reading.engine, { reading, interpretation: null })
  }

  const readings = NATAL_ENGINES.flatMap((e) => states.get(e.id) ?? [])
  return { readings, failures }
}

/** 解讀單一套命盤；已存快取就直接回。 */
export async function interpretNatal(
  deps: Deps,
  { profileId, engine }: { profileId: string; engine: string },
): Promise<Stage1> {
  const engineId = assertEngine(engine)
  const profile = assertProfileId(deps.db, profileId)
  if (!profile) throw new NotFoundError(`找不到個人檔案：${profileId}`)

  const rows = listNatalReadingsByProfile(deps.db, profileId)
  const row = rows.find((r) => r.engine === engineId)
  if (!row) throw new NotFoundError(`找不到 ${engineId} 的命盤，請先執行排盤`)
  if (row.interpretation) return row.interpretation as Stage1

  const question = defaultBirthQuestion(profile.birth)
  const stage1 = await interpretReading(question, row.reading, { model: deps.model })
  setNatalInterpretation(deps.db, profileId, engineId, row.version, stage1)
  return stage1
}

// ---------- profiles（薄包裝，方便 route handler 統一錯誤處理）----------

export function createProfileService(deps: Deps, input: NewProfile): ProfileRow {
  return createProfile(deps.db, input)
}

export function listProfilesService(deps: Deps): ProfileRow[] {
  return listProfiles(deps.db)
}

export function getProfileService(deps: Deps, id: string): ProfileRow {
  const profile = getProfile(deps.db, id)
  if (!profile) throw new NotFoundError(`找不到個人檔案：${id}`)
  return profile
}

export function updateProfileService(
  deps: Deps,
  id: string,
  patch: Partial<NewProfile>,
): ProfileRow {
  const profile = updateProfile(deps.db, id, patch)
  if (!profile) throw new NotFoundError(`找不到個人檔案：${id}`)
  return profile
}

export function deleteProfileService(deps: Deps, id: string): { success: boolean } {
  return { success: deleteProfile(deps.db, id) }
}

export function listDivinationsService(
  deps: Deps,
  opts: { profileId?: string } = {},
): { id: string; createdAt: string; question: QuestionInput; profileId: string | null }[] {
  return listDivinations(deps.db, opts).map((d) => ({
    id: d.id,
    createdAt: d.createdAt,
    question: d.question,
    profileId: d.profileId,
  }))
}

export function getDivinationService(deps: Deps, id: string): DivinationWithFollowups {
  return assertDivination(deps.db, id)
}

export function deleteDivinationService(deps: Deps, id: string): { success: boolean } {
  return { success: deleteDivination(deps.db, id) }
}
