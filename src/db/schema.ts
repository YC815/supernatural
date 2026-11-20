import { sql } from 'drizzle-orm'
import { index, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'
import type { BirthInput, Gender, QuestionInput, Reading } from '@/core/types'
import { json } from './json'

/** 使用者輸入原樣，保留以便重新正規化。 */
export interface RawBirth {
  date: string
  time: string | null
  city: string
  latitude: number
  longitude: number
  timezone: string
  gender: Gender
  calendar: 'solar' | 'lunar'
}

const createdAt = () =>
  text('created_at')
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`)

export const profiles = sqliteTable('profiles', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  rawBirth: json<RawBirth>('raw_birth').notNull(),
  birth: json<BirthInput>('birth').notNull(),
  /** 看人總整合快取：{ key, data }；key 不符就重算（LLM 型別在別處，這裡不綁） */
  natalIntegration: json<unknown>('natal_integration'),
  /** 人物卡摘要快取：{ key, data }；key 含總整合的快取鍵與人物卡 prompt 版本 */
  personaCard: json<unknown>('persona_card'),
  createdAt: createdAt(),
  updatedAt: text('updated_at').notNull(),
})

export const natalReadings = sqliteTable(
  'natal_readings',
  {
    id: text('id').primaryKey(),
    profileId: text('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    engine: text('engine').notNull(),
    version: text('version').notNull(),
    reading: json<Reading>('reading').notNull(),
    /** 階段 1 輸出（LLM 型別在別處，這裡不綁） */
    interpretation: json<unknown>('interpretation'),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('natal_profile_engine_version').on(t.profileId, t.engine, t.version)],
)

export const divinations = sqliteTable(
  'divinations',
  {
    id: text('id').primaryKey(),
    /** 沒填出生資料也能問事；刪除個人檔案時占卜紀錄保留，profileId 變 null */
    profileId: text('profile_id').references(() => profiles.id, { onDelete: 'set null' }),
    question: json<QuestionInput>('question').notNull(),
    understanding: json<unknown>('understanding'),
    seed: text('seed').notNull(),
    ritual: json<unknown>('ritual'),
    readings: json<Reading[]>('readings').notNull(),
    failures: json<unknown>('failures').notNull(),
    interpretations: json<Record<string, unknown>>('interpretations'),
    integration: json<unknown>('integration'),
    /** 分享卡摘要快取：{ v, data }；v 是 prompt 版本，不符就重算。重新整合時清掉。 */
    shareCard: json<unknown>('share_card'),
    createdAt: createdAt(),
  },
  (t) => [index('divinations_profile').on(t.profileId)],
)

export const followups = sqliteTable(
  'followups',
  {
    id: text('id').primaryKey(),
    divinationId: text('divination_id')
      .notNull()
      .references(() => divinations.id, { onDelete: 'cascade' }),
    role: text('role', { enum: ['user', 'assistant'] }).notNull(),
    content: text('content').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('followups_divination').on(t.divinationId)],
)

export type ProfileRow = typeof profiles.$inferSelect
export type NatalReadingRow = typeof natalReadings.$inferSelect
export type DivinationRow = typeof divinations.$inferSelect
export type FollowupRow = typeof followups.$inferSelect
