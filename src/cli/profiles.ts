/** 命主檔案：存原始出生資料，每次起盤才正規化，engine 升版不會讀到過期欄位。 */

import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { RawBirth } from '@/core/time'

export interface Profile {
  name: string
  /** 出生地名稱（查城市表用）；手給經緯度時為 null */
  place: string | null
  birth: RawBirth
}

const NAME_RE = /^[^/\\.\s][^/\\]{0,63}$/

function assertName(name: string): void {
  if (!NAME_RE.test(name)) throw new Error(`命主名稱不合法：${name}`)
}

function profileDir(home: string): string {
  return join(home, 'profiles')
}

function profilePath(home: string, name: string): string {
  assertName(name)
  return join(profileDir(home), `${name}.json`)
}

export function saveProfile(home: string, profile: Profile): string {
  const path = profilePath(home, profile.name)
  mkdirSync(profileDir(home), { recursive: true })
  writeFileSync(path, JSON.stringify(profile, null, 2) + '\n')
  return path
}

export function loadProfile(home: string, name: string): Profile {
  const path = profilePath(home, name)
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as Profile
  } catch {
    throw new Error(`找不到命主：${name}（先用 profile save 建立）`)
  }
}

export function listProfiles(home: string): string[] {
  try {
    return readdirSync(profileDir(home))
      .filter((f) => f.endsWith('.json'))
      .map((f) => f.slice(0, -'.json'.length))
      .sort()
  } catch {
    return []
  }
}

export function deleteProfile(home: string, name: string): void {
  rmSync(profilePath(home, name))
}
