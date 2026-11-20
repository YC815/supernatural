import { z } from 'zod'

const topic = z.enum(['感情', '事業', '財運', '健康', '學業', '其他'])
const timeframe = z.enum(['三個月', '今年', '不限'])
export const engineIdSchema = z.enum([
  'iching',
  'meihua',
  'tarot',
  'qian',
  'horary',
  'bazi',
  'ziwei',
  'natal',
  'numerology',
])

/** 階段 0：問題理解 */
export const stage0Schema = z.object({
  topic,
  timeframe,
  cleanedQuestion: z.string(),
  safetyFlag: z.enum(['none', 'health', 'legal', 'self-harm']),
})
export type Stage0 = z.infer<typeof stage0Schema>

/** 階段 1：逐套解讀 */
export const stage1Schema = z.object({
  verdict: z.string(),
  points: z.array(
    z.object({
      text: z.string(),
      factIds: z.array(z.string()).min(1),
    }),
  ),
})
export type Stage1 = z.infer<typeof stage1Schema>

/** 階段 2：總整合 */
const citedSchema = z.object({
  text: z.string(),
  citations: z
    .array(
      z.object({
        engine: engineIdSchema,
        factIds: z.array(z.string()),
      }),
    )
    .min(1),
})
export type Cited = z.infer<typeof citedSchema>

export const stage2Schema = z.object({
  consensus: z.array(citedSchema),
  conflicts: z.array(
    z.object({
      text: z.string(),
      sides: z.array(
        z.object({
          engine: engineIdSchema,
          position: z.string(),
          factIds: z.array(z.string()),
        }),
      ),
    }),
  ),
  answer: z.array(citedSchema),
  advice: z.array(citedSchema),
})
export type Stage2 = z.infer<typeof stage2Schema>
