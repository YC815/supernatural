/**
 * API 契約：request zod schema 與 response TypeScript 型別。
 * 此檔不可 import db 或 node 專用模組，讓前端可以安全引用。
 */

import { z } from 'zod'
import type { BirthInput, EngineId, QuestionInput, Reading } from '@/core/types'
import type { NatalIntegration, PersonaCard, ShareCard, Stage0, Stage1, Stage2 } from '@/llm/schemas'
import type { Failure } from '@/orchestrator'

const placeSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  timezone: z.string(),
})

const ritualSchema = z.object({
  input: z.unknown().optional(),
  chart: z.unknown().optional(),
  /** 使用者點擊的時間戳（ms），存進 db 的 ritual 欄位 */
  clickTimes: z.array(z.number()).optional(),
})

const topicSchema = z.enum(['感情', '事業', '財運', '健康', '學業', '其他'])
const timeframeSchema = z.enum(['三個月', '今年', '不限'])

// POST /api/question
export const askQuestionRequestSchema = z.object({ text: z.string().min(1) })
export type AskQuestionRequest = z.infer<typeof askQuestionRequestSchema>
export type AskQuestionResponse = Stage0

// GET|POST /api/divinations
export const createDivinationRequestSchema = z.object({
  text: z.string().min(1),
  /** 前端儀式用的 seed，後端原樣存檔 */
  seed: z.string().min(1),
  /** 使用者手選；沒給就交給 Stage 0 判斷 */
  topic: topicSchema.optional(),
  timeframe: timeframeSchema.optional(),
  place: placeSchema.optional(),
  profileId: z.string().uuid().optional(),
  rituals: z.partialRecord(z.enum(['iching', 'meihua', 'tarot', 'qian']), ritualSchema).optional(),
})
export type CreateDivinationRequest = z.infer<typeof createDivinationRequestSchema>
export type DivinationListItem = {
  id: string
  createdAt: string
  question: QuestionInput
  profileId: string | null
  /** 問事時帶入的個人檔案；沒帶或已刪除為 null */
  profileName: string | null
}
export type DivinationListResponse = DivinationListItem[]
export type CreateDivinationResponse = {
  id: string
  readings: Reading[]
  failures: Failure[]
}

// GET|DELETE /api/divinations/[id]
export type DivinationDetailResponse = {
  id: string
  profileId: string | null
  profileName: string | null
  question: QuestionInput
  seed: string
  understanding: Stage0 | null
  ritual: unknown
  readings: Reading[]
  failures: Failure[]
  interpretations: Record<EngineId, Stage1> | null
  integration: Stage2 | null
  createdAt: string
  followups: { id: string; role: 'user' | 'assistant'; content: string; createdAt: string }[]
}

// POST /api/divinations/[id]/interpret
export const interpretRequestSchema = z.object({ engine: z.string() })
export type InterpretRequest = z.infer<typeof interpretRequestSchema>
export type InterpretResponse = Stage1

// POST /api/divinations/[id]/integrate
export type IntegrateResponse = Stage2

// POST /api/divinations/[id]/share
export type ShareResponse = ShareCard

// POST /api/divinations/[id]/followup
export const followupRequestSchema = z.object({ message: z.string().min(1) })
export type FollowupRequest = z.infer<typeof followupRequestSchema>

// ---------- profiles ----------

const genderSchema = z.enum(['male', 'female'])
const latitudeSchema = z.number().min(-90).max(90)
const longitudeSchema = z.number().min(-180).max(180)
const timezoneSchema = z.string().refine(isValidTimezone, '無效的 IANA 時區')
const localIsoSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, '需為 YYYY-MM-DDTHH:mm')

function isValidTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

/** 使用者輸入原樣（對照 src/db/schema.ts 的 RawBirth）。 */
export const rawBirthSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '需為 YYYY-MM-DD'),
  time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, '需為 HH:mm')
    .nullable(),
  city: z.string().min(1),
  latitude: latitudeSchema,
  longitude: longitudeSchema,
  timezone: timezoneSchema,
  gender: genderSchema,
  fullName: z.string().trim().min(1).max(10).optional(),
  calendar: z.enum(['solar', 'lunar']),
})

/** 正規化後的出生資料（對照 src/core/types.ts 的 BirthInput）。 */
export const birthSchema = z.object({
  instant: z.string().datetime(),
  localCivil: localIsoSchema,
  trueSolar: localIsoSchema,
  timeKnown: z.boolean(),
  latitude: latitudeSchema,
  longitude: longitudeSchema,
  timezone: timezoneSchema,
  gender: genderSchema,
  fullName: z.string().trim().min(1).max(10).optional(),
})

// GET|POST /api/profiles
export const createProfileRequestSchema = z.object({
  name: z.string().trim().min(1),
  rawBirth: rawBirthSchema,
  birth: birthSchema,
})
export type CreateProfileRequest = z.infer<typeof createProfileRequestSchema>
export type ProfileResponse = {
  id: string
  name: string
  rawBirth: z.infer<typeof rawBirthSchema>
  birth: BirthInput
  createdAt: string
  updatedAt: string
}
export type ProfileListResponse = ProfileResponse[]

// GET|PATCH|DELETE /api/profiles/[id]
export const updateProfileRequestSchema = z.object({
  name: z.string().trim().min(1).optional(),
  rawBirth: rawBirthSchema.optional(),
  birth: birthSchema.optional(),
})
export type UpdateProfileRequest = z.infer<typeof updateProfileRequestSchema>

// GET /api/profiles/[id]/natal：已存的命盤與解讀；缺的盤會順便補排
export type NatalReadingState = {
  reading: Reading
  /** 尚未解讀為 null */
  interpretation: Stage1 | null
}
export type NatalStateResponse = {
  readings: NatalReadingState[]
  /** 看人總整合；還沒算或已過期為 null */
  integration: NatalIntegration | null
  failures: Failure[]
}

// POST /api/profiles/[id]/natal
export type CastNatalResponse = {
  readings: Reading[]
  failures: Failure[]
}

// POST /api/profiles/[id]/natal/[engine]/interpret
export type InterpretNatalResponse = Stage1

// POST /api/profiles/[id]/natal/integrate：缺的解讀會先補，結果有快取
export type IntegrateNatalResponse = NatalIntegration

// POST /api/profiles/[id]/share
export type PersonaResponse = PersonaCard
