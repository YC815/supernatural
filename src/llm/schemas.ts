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
  'name',
  'liuyao',
  'xiaoliuren',
  'daliuren',
  'qimen',
  'lingqi',
  'lenormand',
  'runes',
  'ogham',
  'geomancy',
  'cezi',
  'chenggu',
  'shengxiao',
  'huangli',
  'jiuxing',
  'tzolkin',
  'xiu',
  'celtictree',
  'heluo',
  'humandesign',
  'jyotish',
  'chaldean',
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

const conflictsSchema = z.array(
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
)

export const stage2Schema = z.object({
  consensus: z.array(citedSchema),
  conflicts: conflictsSchema,
  answer: z.array(citedSchema),
  advice: z.array(citedSchema),
})
export type Stage2 = z.infer<typeof stage2Schema>

/** 看人總整合：把所有命盤合起來描述這個人。 */
export const natalTopicSchema = z.enum(['個性', '感情與人際', '工作與錢', '身體與作息', '接下來幾年'])
export const natalIntegrationSchema = z.object({
  /** 兩三句話認識你 */
  portrait: z.array(citedSchema),
  topics: z.array(citedSchema.extend({ topic: natalTopicSchema })),
  consensus: z.array(citedSchema),
  conflicts: conflictsSchema,
  advice: z.array(citedSchema),
})
export type NatalIntegration = z.infer<typeof natalIntegrationSchema>

/**
 * 分享卡：把整合結果壓成塞得進 9:16 圖片的短句。
 * 字數上限寫在 SHARE_LIMITS，由程式檢查、超過就要模型重寫（不放進 schema，避免結構化輸出直接失敗）。
 */
export const shareCardSchema = z.object({
  /** 問題太長時的壓縮版；原問題夠短時程式直接用原文，不看這欄 */
  question: z.string(),
  /** 一句話直接回答問題 */
  headline: z.string(),
  points: z.array(citedSchema).min(2).max(3),
  advice: citedSchema,
})
export type ShareCard = z.infer<typeof shareCardSchema>

/** 以字元數計（Array.from，一個中文字算 1）。數字配合卡片版面：見 src/components/share/render.ts。 */
export const SHARE_LIMITS = {
  question: 36,
  headline: 20,
  point: 30,
  advice: 32,
} as const

/** 人物卡：把看人總整合壓成圖片塞得下的短句。 */
export const personaCardSchema = z.object({
  /** 一句話的你 */
  headline: z.string(),
  traits: z.array(citedSchema.extend({ topic: natalTopicSchema })).min(2).max(3),
  advice: citedSchema,
})
export type PersonaCard = z.infer<typeof personaCardSchema>

export const PERSONA_LIMITS = {
  headline: 20,
  trait: 28,
  advice: 32,
} as const
