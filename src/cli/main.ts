/**
 * supernatural skill 的命令列入口。只負責參數、檔案、時間與亂數種子；起盤邏輯在 ./cast。
 * 用法見 skill/supernatural/SKILL.md。
 */

import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import type { RawBirth } from '@/core/time'
import type { Focus, Gender, QuestionInput, Reading, Timeframe, Topic } from '@/core/types'
import { translateFact } from '@/data/translations'
import { DIVINATION_ENGINES, NATAL_ENGINES } from '@/orchestrator/registry'
import {
  castDivination,
  castNatal,
  resolveCity,
  selectEngines,
  verifyCitations,
  type CastResult,
  type Place,
} from './cast'
import { deleteProfile, listProfiles, loadProfile, saveProfile, type Profile } from './profiles'

const TOPICS: readonly Topic[] = ['感情', '事業', '財運', '健康', '學業', '其他']
const TIMEFRAMES: readonly Timeframe[] = ['三個月', '今年', '不限']
const GENDERS: Record<string, Gender> = { male: 'male', female: 'female', 男: 'male', 女: 'female' }
const DEFAULT_PLACE = '台北'

const OPTIONS = {
  date: { type: 'string' },
  time: { type: 'string' },
  place: { type: 'string' },
  lat: { type: 'string' },
  lon: { type: 'string' },
  tz: { type: 'string' },
  gender: { type: 'string' },
  'full-name': { type: 'string' },
  profile: { type: 'string' },
  question: { type: 'string' },
  topic: { type: 'string' },
  timeframe: { type: 'string' },
  input: { type: 'string' },
  seed: { type: 'string' },
  at: { type: 'string' },
  ids: { type: 'string' },
} as const

type Flags = ReturnType<typeof parseArgs<{ options: typeof OPTIONS; allowPositionals: true }>>['values']

function home(): string {
  return process.env.SUPERNATURAL_HOME ?? join(homedir(), '.supernatural')
}

function pick<T extends string>(value: string | undefined, allowed: readonly T[], fallback: T, label: string): T {
  if (value === undefined) return fallback
  if ((allowed as readonly string[]).includes(value)) return value as T
  throw new Error(`${label} 只能是：${allowed.join('、')}`)
}

function required(value: string | undefined, flag: string): string {
  if (value === undefined || value === '') throw new Error(`缺少 --${flag}`)
  return value
}

function number(value: string, flag: string): number {
  const n = Number(value)
  if (!Number.isFinite(n)) throw new Error(`--${flag} 不是數字：${value}`)
  return n
}

/** --lat/--lon/--tz 三個一起給就用座標，否則查城市表。 */
function resolvePlace(flags: Flags, fallback?: string): { place: Place; name: string | null } {
  if (flags.lat !== undefined || flags.lon !== undefined || flags.tz !== undefined) {
    return {
      name: null,
      place: {
        latitude: number(required(flags.lat, 'lat'), 'lat'),
        longitude: number(required(flags.lon, 'lon'), 'lon'),
        timezone: required(flags.tz, 'tz'),
      },
    }
  }
  const name = flags.place ?? fallback
  if (name === undefined) throw new Error('缺少出生地：--place <城市> 或 --lat --lon --tz')
  const city = resolveCity(name)
  return { name: city.name, place: { latitude: city.latitude, longitude: city.longitude, timezone: city.timezone } }
}

function birthFromFlags(flags: Flags): { birth: RawBirth; placeName: string | null } {
  const date = required(flags.date, 'date')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('--date 格式是 YYYY-MM-DD（公曆）')
  const time = flags.time === undefined || flags.time === 'unknown' ? null : flags.time
  if (time !== null && !/^\d{2}:\d{2}$/.test(time)) throw new Error('--time 格式是 HH:mm，不詳就給 unknown')
  const gender = GENDERS[required(flags.gender, 'gender')]
  if (!gender) throw new Error('--gender 只能是 male/female（或 男/女）')
  const { place, name } = resolvePlace(flags)
  const fullName = flags['full-name']?.trim()
  return {
    placeName: name,
    birth: { date, time, ...place, gender, ...(fullName ? { fullName } : {}) },
  }
}

function focusFromFlags(flags: Flags): Focus {
  return {
    topic: pick(flags.topic, TOPICS, '其他', '--topic'),
    timeframe: pick(flags.timeframe, TIMEFRAMES, '不限', '--timeframe'),
  }
}

/** --at 指定起盤瞬間（重現某次時間起卦的結果）；不給就是現在。 */
function castTime(at: string | undefined): Date {
  if (at === undefined) return new Date()
  const t = new Date(at)
  if (Number.isNaN(t.getTime())) throw new Error(`--at 不是合法的 ISO 時間：${at}`)
  return t
}

function castOptions(flags: Flags) {
  return { seed: flags.seed ?? randomUUID(), now: castTime(flags.at), focus: focusFromFlags(flags) }
}

/** 存一份完整結果給 verify 用，並把路徑放在輸出最前面。 */
function emit(result: CastResult, extra: Record<string, unknown> = {}): void {
  const dir = join(home(), 'readings')
  mkdirSync(dir, { recursive: true })
  const file = join(dir, `${result.seed}.json`)
  writeFileSync(file, JSON.stringify(result, null, 2) + '\n')
  print({ readingFile: file, ...extra, ...result, readings: result.readings.map(withTranslations) })
}

/** 白話譯文由 LLM 產生，只是讀原文的輔助；引用時仍以 statement 為準。 */
function withTranslations(reading: Reading) {
  return {
    ...reading,
    facts: reading.facts.map((f) => ({ ...f, translation: translateFact(f.id) ?? null })),
  }
}

function print(value: unknown): void {
  process.stdout.write(JSON.stringify(value, null, 2) + '\n')
}

function cmdList(): void {
  const row = (e: (typeof NATAL_ENGINES)[number]) => ({ id: e.id, version: e.version, school: e.school })
  print({ natal: NATAL_ENGINES.map(row), ask: DIVINATION_ENGINES.map(row) })
}

function cmdProfile(args: string[], flags: Flags): void {
  const [action, name] = args
  if (action === 'list') return print(listProfiles(home()))
  if (action === 'show') return print(loadProfile(home(), required(name, 'name（位置參數）')))
  if (action === 'delete') {
    deleteProfile(home(), required(name, 'name（位置參數）'))
    return print({ deleted: name })
  }
  if (action === 'save') {
    const { birth, placeName } = birthFromFlags(flags)
    const profile: Profile = { name: required(name, 'name（位置參數）'), place: placeName, birth }
    return print({ saved: saveProfile(home(), profile), profile })
  }
  throw new Error('profile 子命令：save | list | show | delete')
}

function cmdNatal(args: string[], flags: Flags): void {
  const engines = selectEngines(required(args[0], 'engine（位置參數）'), 'natal')
  const birth = flags.profile ? loadProfile(home(), flags.profile).birth : birthFromFlags(flags).birth
  emit(castNatal(engines, birth, castOptions(flags)), { profile: flags.profile ?? null })
}

function cmdAsk(args: string[], flags: Flags): void {
  const engines = selectEngines(required(args[0], 'engine（位置參數）'), 'divination')
  const opts = castOptions(flags)
  const { place, name } = resolvePlace(flags, DEFAULT_PLACE)
  const question: QuestionInput = {
    text: required(flags.question, 'question'),
    topic: opts.focus.topic,
    timeframe: opts.focus.timeframe,
    askedAt: opts.now.toISOString(),
    ...place,
  }
  const overrides = flags.input ? (JSON.parse(flags.input) as Record<string, unknown>) : {}
  emit(castDivination(engines, question, overrides, opts), { question, place: name })
}

function cmdVerify(args: string[], flags: Flags): void {
  const file = required(args[0], 'readingFile（位置參數）')
  const result = JSON.parse(readFileSync(file, 'utf8')) as CastResult
  const ids = required(flags.ids, 'ids')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  const verdict = verifyCitations(result.readings, ids)
  print(verdict)
  if (!verdict.ok) process.exitCode = 1
}

const COMMANDS: Record<string, (args: string[], flags: Flags) => void> = {
  list: cmdList,
  profile: cmdProfile,
  natal: cmdNatal,
  ask: cmdAsk,
  verify: cmdVerify,
}

function main(argv: string[]): void {
  const { values, positionals } = parseArgs({ args: argv, options: OPTIONS, allowPositionals: true })
  const [command, ...rest] = positionals
  const run = command ? COMMANDS[command] : undefined
  if (!run) throw new Error(`命令：${Object.keys(COMMANDS).join(' | ')}`)
  run(rest, values)
}

try {
  main(process.argv.slice(2))
} catch (err) {
  process.stderr.write(`錯誤：${err instanceof Error ? err.message : String(err)}\n`)
  process.exitCode = 2
}
