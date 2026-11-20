import { generateText, Output, streamText } from 'ai'
import type { LanguageModel, ModelMessage } from 'ai'
import type { z } from 'zod'
import type { QuestionInput, Reading } from '@/core/types'
import { validateNatalIntegration, validateStage1, validateStage2 } from './citations'
import { getModel } from './config'
import {
  natalIntegrationPrompt,
  natalStage1Prompt,
  retryFeedback,
  stage0Prompt,
  stage1Prompt,
  stage2Prompt,
  stage3System,
  type PromptPair,
  type SafetyFlag,
} from './prompts'
import {
  natalIntegrationSchema,
  stage0Schema,
  stage1Schema,
  stage2Schema,
  type NatalIntegration,
  type Stage0,
  type Stage1,
  type Stage2,
} from './schemas'

export const MAX_RETRIES = 2

export interface StageOptions {
  /** 注入 model（測試用）；未給就依 tier 從環境變數建立 */
  model?: LanguageModel
  /** 階段 0 的結果；非 none 時階段 1–3 會加上安全提醒 */
  safetyFlag?: SafetyFlag
  /** 階段 3 串流結束時的回呼（把對話存進 db 用） */
  onFinish?: Parameters<typeof streamText>[0]['onFinish']
}

export class CitationError extends Error {
  constructor(public readonly invalidIds: string[]) {
    super(`LLM 重試後仍引用不存在的 factId：${invalidIds.join('、')}`)
    this.name = 'CitationError'
  }
}

interface CitedCall<T> {
  model: LanguageModel
  schema: z.ZodType<T>
  prompt: PromptPair
  /** 回傳無效的 factId；空陣列代表通過 */
  validate: (output: T) => string[]
}

/** 結構化輸出＋引用驗證＋重試：把壞 id 回饋給模型，最多重試 MAX_RETRIES 次。 */
async function generateCited<T>(call: CitedCall<T>): Promise<T> {
  const messages: ModelMessage[] = [{ role: 'user', content: call.prompt.user }]
  let invalid: string[] = []
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const { output } = await generateText({
      model: call.model,
      system: call.prompt.system,
      messages,
      output: Output.object({ schema: call.schema }),
    })
    invalid = call.validate(output)
    if (invalid.length === 0) return output
    messages.push(
      { role: 'assistant', content: JSON.stringify(output) },
      { role: 'user', content: retryFeedback(invalid) },
    )
  }
  throw new CitationError(invalid)
}

/** 階段 0：問題理解 */
export async function understandQuestion(
  text: string,
  opts: StageOptions = {},
): Promise<Stage0> {
  const prompt = stage0Prompt(text)
  const { output } = await generateText({
    model: opts.model ?? getModel('fast'),
    system: prompt.system,
    prompt: prompt.user,
    output: Output.object({ schema: stage0Schema }),
  })
  return output
}

/** 階段 1：逐套解讀 */
export function interpretReading(
  question: QuestionInput,
  reading: Reading,
  opts: StageOptions = {},
): Promise<Stage1> {
  return generateCited({
    model: opts.model ?? getModel('standard'),
    schema: stage1Schema,
    prompt: stage1Prompt(question, reading, opts.safetyFlag),
    validate: (out) => validateStage1(out, reading.facts),
  })
}

/** 階段 2：總整合。stage1Results 以 engine id 為鍵。 */
export function integrate(
  question: QuestionInput,
  readings: Reading[],
  stage1Results: Record<string, Stage1>,
  opts: StageOptions = {},
): Promise<Stage2> {
  return generateCited({
    model: opts.model ?? getModel('strong'),
    schema: stage2Schema,
    prompt: stage2Prompt(question, readings, stage1Results, opts.safetyFlag),
    validate: (out) => validateStage2(out, readings),
  })
}

/** 看人：單套命盤解讀。 */
export function interpretNatalReading(reading: Reading, opts: StageOptions = {}): Promise<Stage1> {
  return generateCited({
    model: opts.model ?? getModel('standard'),
    schema: stage1Schema,
    prompt: natalStage1Prompt(reading),
    validate: (out) => validateStage1(out, reading.facts),
  })
}

/** 看人：所有命盤總整合。stage1Results 以 engine id 為鍵。 */
export function integrateNatalReadings(
  readings: Reading[],
  stage1Results: Record<string, Stage1>,
  opts: StageOptions = {},
): Promise<NatalIntegration> {
  return generateCited({
    model: opts.model ?? getModel('strong'),
    schema: natalIntegrationSchema,
    prompt: natalIntegrationPrompt(readings, stage1Results),
    validate: (out) => validateNatalIntegration(out, readings),
  })
}

/** 階段 3：追問，回傳 streamText 結果（用 `.textStream` 或 `.toTextStreamResponse()` 消費）。 */
export function followUp(
  question: QuestionInput,
  readings: Reading[],
  integration: Stage2,
  messages: ModelMessage[],
  opts: StageOptions = {},
) {
  return streamText({
    model: opts.model ?? getModel('standard'),
    system: stage3System(question, readings, integration, opts.safetyFlag),
    messages,
    onFinish: opts.onFinish,
  })
}
