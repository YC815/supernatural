/** 看人頁面用的 API client。只 import 型別與 contracts 的型別，不碰 db／server。 */
import type {
  PersonaResponse,
  CastNatalResponse,
  CreateProfileRequest,
  IntegrateNatalResponse,
  InterpretNatalResponse,
  NatalStateResponse,
  ProfileListResponse,
  ProfileResponse,
  UpdateProfileRequest,
} from '@/app/api/contracts'
import type { ProfileDraft } from './logic'

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
  })
  const body: unknown = await res.json().catch(() => null)
  if (res.ok) return body as T
  const message = (body as { error?: string } | null)?.error ?? `請求失敗（${res.status}）`
  throw new ApiError(message, res.status)
}

const json = (method: string, data: unknown): RequestInit => ({ method, body: JSON.stringify(data) })

/** 沒填姓名時的預設名稱（API 要求姓名非空）。 */
export const DEFAULT_PROFILE_NAME = '未命名'

export function draftToRequest(draft: ProfileDraft): CreateProfileRequest {
  return { name: draft.name || DEFAULT_PROFILE_NAME, rawBirth: draft.raw, birth: draft.birth }
}

const profileUrl = (id: string) => `/api/profiles/${encodeURIComponent(id)}`

export const profilesApi = {
  list: () => request<ProfileListResponse>('/api/profiles'),
  get: (id: string) => request<ProfileResponse>(profileUrl(id)),
  create: (data: CreateProfileRequest) => request<ProfileResponse>('/api/profiles', json('POST', data)),
  update: (id: string, data: UpdateProfileRequest) => request<ProfileResponse>(profileUrl(id), json('PATCH', data)),
  remove: (id: string) => request<{ success: boolean }>(profileUrl(id), { method: 'DELETE' }),
  castNatal: (id: string) => request<CastNatalResponse>(`${profileUrl(id)}/natal`, { method: 'POST' }),
  natalState: (id: string) => request<NatalStateResponse>(`${profileUrl(id)}/natal`),
  interpret: (id: string, engine: string) =>
    request<InterpretNatalResponse>(`${profileUrl(id)}/natal/${encodeURIComponent(engine)}/interpret`, {
      method: 'POST',
    }),
  integrate: (id: string) =>
    request<IntegrateNatalResponse>(`${profileUrl(id)}/natal/integrate`, { method: 'POST' }),
  persona: (id: string) => request<PersonaResponse>(`${profileUrl(id)}/share`, { method: 'POST' }),
}

/** 用 draft 還原表單初始值（DB 存的 rawBirth 與 birth）。 */
export function profileToDraft(profile: ProfileResponse): ProfileDraft {
  return {
    name: profile.name === DEFAULT_PROFILE_NAME ? '' : profile.name,
    raw: profile.rawBirth,
    birth: profile.birth,
  }
}
