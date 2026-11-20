/**
 * API 契約：request zod schema 與 response TypeScript 型別。
 * 此檔不可 import db 或 node 專用模組，讓前端可以安全引用。
 */

import { z } from 'zod'
import type { BirthInput, EngineId, QuestionInput, Reading } from '@/core/types'
import type { Stage0, Stage1, Stage2 } from '@/llm/schemas'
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

// POST /api/divinations/[id]/followup
export const followupRequestSchema = z.object({ message: z.string().min(1) })
export type FollowupRequest = z.infer<typeof followupRequestSchema>

// GET|POST /api/profiles
export const createProfileRequestSchema = z.object({
  name: z.string().min(1),
  rawBirth: z.unknown(),
  birth: z.unknown(),
})
export type CreateProfileRequest = z.infer<typeof createProfileRequestSchema>
export type ProfileResponse = {
  id: string
  name: string
  rawBirth: unknown
  birth: BirthInput
  createdAt: string
  updatedAt: string
}
export type ProfileListResponse = ProfileResponse[]

// GET|PATCH|DELETE /api/profiles/[id]
export const updateProfileRequestSchema = z.object({
  name: z.string().min(1).optional(),
  rawBirth: z.unknown().optional(),
  birth: z.unknown().optional(),
})
export type UpdateProfileRequest = z.infer<typeof updateProfileRequestSchema>

// POST /api/profiles/[id]/natal
export type CastNatalResponse = {
  readings: Reading[]
  failures: Failure[]
}

// POST /api/profiles/[id]/natal/[engine]/interpret
export type InterpretNatalResponse = Stage1
