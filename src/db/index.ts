/**
 * 本機 SQLite 儲存層（better-sqlite3 + Drizzle）。僅限 server 使用。
 * 不加 `import 'server-only'`：該套件未安裝，且 vitest 下會因 export condition 而炸；
 * 由 eslint 對 engines/core 的 import 限制與「只在 route handler／server action 引用」把關。
 */
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import Database from 'better-sqlite3'
import { and, asc, desc, eq, sql } from 'drizzle-orm'
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import * as schema from './schema'
import {
  divinations,
  followups,
  natalReadings,
  profiles,
  type DivinationRow,
  type FollowupRow,
  type NatalReadingRow,
  type ProfileRow,
} from './schema'

export * from './schema'

export type Db = BetterSQLite3Database<typeof schema>

export const DEFAULT_DB_PATH = './data/supernatural.db'

const newId = () => crypto.randomUUID()
const nowIso = () => new Date().toISOString()

/** 開啟資料庫：自動建目錄、開外鍵、套用 migrations。`':memory:'` 供測試。 */
export function openDb(path: string = process.env.SUPERNATURAL_DB ?? DEFAULT_DB_PATH): Db {
  if (path !== ':memory:') mkdirSync(dirname(resolve(path)), { recursive: true })
  const sqlite = new Database(path)
  sqlite.pragma('journal_mode = WAL')
  sqlite.pragma('foreign_keys = ON')
  const db = drizzle(sqlite, { schema })
  migrate(db, { migrationsFolder: resolve(process.cwd(), 'drizzle') })
  return db
}

let singleton: Db | undefined

/** server 用單例。 */
export function getDb(): Db {
  singleton ??= openDb()
  return singleton
}

// ---------- profiles ----------

export type NewProfile = Pick<ProfileRow, 'name' | 'rawBirth' | 'birth'>

export function createProfile(db: Db, input: NewProfile): ProfileRow {
  const now = nowIso()
  return db
    .insert(profiles)
    .values({ ...input, id: newId(), createdAt: now, updatedAt: now })
    .returning()
    .get()
}

export function listProfiles(db: Db): ProfileRow[] {
  return db.select().from(profiles).orderBy(desc(profiles.createdAt)).all()
}

export function getProfile(db: Db, id: string): ProfileRow | undefined {
  return db.select().from(profiles).where(eq(profiles.id, id)).get()
}

export function updateProfile(
  db: Db,
  id: string,
  patch: Partial<NewProfile>,
): ProfileRow | undefined {
  return db
    .update(profiles)
    .set({ ...patch, updatedAt: nowIso() })
    .where(eq(profiles.id, id))
    .returning()
    .get()
}

/** 寫入看人總整合快取；不動 updatedAt（這是衍生資料，不是使用者編輯）。 */
export function setNatalIntegration(db: Db, id: string, value: unknown): void {
  db.update(profiles).set({ natalIntegration: value }).where(eq(profiles.id, id)).run()
}

export function setProfilePersonaCard(db: Db, id: string, value: unknown): void {
  db.update(profiles).set({ personaCard: value }).where(eq(profiles.id, id)).run()
}

export function deleteProfile(db: Db, id: string): boolean {
  return db.delete(profiles).where(eq(profiles.id, id)).returning().all().length > 0
}

// ---------- natal readings ----------

export type NewNatalReading = Pick<
  NatalReadingRow,
  'profileId' | 'engine' | 'version' | 'reading'
>

/** 同 (profileId, engine, version) 覆寫 reading，並清掉舊的 interpretation（盤已變）。 */
export function upsertNatalReading(db: Db, input: NewNatalReading): NatalReadingRow {
  const now = nowIso()
  return db
    .insert(natalReadings)
    .values({ ...input, id: newId(), createdAt: now })
    .onConflictDoUpdate({
      target: [natalReadings.profileId, natalReadings.engine, natalReadings.version],
      set: { reading: input.reading, interpretation: null, createdAt: now },
    })
    .returning()
    .get()
}

export function listNatalReadingsByProfile(db: Db, profileId: string): NatalReadingRow[] {
  return db
    .select()
    .from(natalReadings)
    .where(eq(natalReadings.profileId, profileId))
    .orderBy(asc(natalReadings.engine), asc(natalReadings.version))
    .all()
}

export function setNatalInterpretation(
  db: Db,
  profileId: string,
  engine: string,
  version: string,
  interpretation: unknown,
): NatalReadingRow | undefined {
  return db
    .update(natalReadings)
    .set({ interpretation })
    .where(
      and(
        eq(natalReadings.profileId, profileId),
        eq(natalReadings.engine, engine),
        eq(natalReadings.version, version),
      ),
    )
    .returning()
    .get()
}

// ---------- divinations ----------

export type NewDivination = Pick<
  DivinationRow,
  'profileId' | 'question' | 'seed' | 'readings' | 'failures'
> &
  Partial<Pick<DivinationRow, 'understanding' | 'ritual'>>

export type DivinationWithFollowups = DivinationRow & { followups: FollowupRow[] }

export function createDivination(db: Db, input: NewDivination): DivinationRow {
  return db
    .insert(divinations)
    .values({ ...input, id: newId(), createdAt: nowIso() })
    .returning()
    .get()
}

export function getDivination(db: Db, id: string): DivinationWithFollowups | undefined {
  const row = db.select().from(divinations).where(eq(divinations.id, id)).get()
  if (!row) return undefined
  const rows = db
    .select()
    .from(followups)
    .where(eq(followups.divinationId, id))
    .orderBy(asc(followups.createdAt), sql`rowid`)
    .all()
  return { ...row, followups: rows }
}

/** 新到舊；可依 profileId 篩。 */
export function listDivinations(db: Db, opts: { profileId?: string } = {}): DivinationRow[] {
  const where = opts.profileId ? eq(divinations.profileId, opts.profileId) : undefined
  return db
    .select()
    .from(divinations)
    .where(where)
    .orderBy(desc(divinations.createdAt), sql`rowid desc`)
    .all()
}

/** 寫入某一套 engine 的階段 1 輸出，其他套保留。 */
export function setDivinationInterpretation(
  db: Db,
  id: string,
  engine: string,
  output: unknown,
): DivinationRow | undefined {
  return db.transaction((tx) => {
    const row = tx.select().from(divinations).where(eq(divinations.id, id)).get()
    if (!row) return undefined
    const interpretations = { ...(row.interpretations ?? {}), [engine]: output }
    return tx
      .update(divinations)
      .set({ interpretations })
      .where(eq(divinations.id, id))
      .returning()
      .get()
  })
}

export function setDivinationIntegration(
  db: Db,
  id: string,
  integration: unknown,
): DivinationRow | undefined {
  // 分享卡是從整合結果壓出來的，整合重做就一起作廢。
  return db
    .update(divinations)
    .set({ integration, shareCard: null })
    .where(eq(divinations.id, id))
    .returning()
    .get()
}

export function setDivinationShareCard(db: Db, id: string, shareCard: unknown): DivinationRow | undefined {
  return db.update(divinations).set({ shareCard }).where(eq(divinations.id, id)).returning().get()
}

export function addFollowup(
  db: Db,
  divinationId: string,
  role: FollowupRow['role'],
  content: string,
): FollowupRow {
  return db
    .insert(followups)
    .values({ id: newId(), divinationId, role, content, createdAt: nowIso() })
    .returning()
    .get()
}

export function deleteDivination(db: Db, id: string): boolean {
  return db.delete(divinations).where(eq(divinations.id, id)).returning().all().length > 0
}
