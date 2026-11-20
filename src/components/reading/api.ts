import type {
  DivinationDetailResponse,
  IntegrateResponse,
  InterpretResponse,
  ShareResponse,
} from '@/app/api/contracts'

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function toApiError(res: Response): Promise<ApiError> {
  let message = `伺服器回應 ${res.status}`
  try {
    const body = (await res.json()) as { error?: unknown }
    if (typeof body.error === 'string') message = body.error
  } catch {
    // 不是 JSON，沿用狀態碼說明
  }
  return new ApiError(message, res.status)
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  if (!res.ok) throw await toApiError(res)
  return (await res.json()) as T
}

const post = (body?: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: body === undefined ? undefined : JSON.stringify(body),
})

export const fetchDivination = (id: string) =>
  request<DivinationDetailResponse>(`/api/divinations/${id}`)

export const interpretEngine = (id: string, engine: string) =>
  request<InterpretResponse>(`/api/divinations/${id}/interpret`, post({ engine }))

export const integrateDivination = (id: string) =>
  request<IntegrateResponse>(`/api/divinations/${id}/integrate`, post())

export const deleteDivination = (id: string) =>
  request<{ success: boolean }>(`/api/divinations/${id}`, { method: 'DELETE' })

/** 讀追問的 text stream，每收到一段就呼叫 onChunk；回傳完整文字。 */
export async function streamFollowup(
  id: string,
  message: string,
  onChunk: (text: string) => void,
): Promise<string> {
  const res = await fetch(`/api/divinations/${id}/followup`, post({ message }))
  if (!res.ok) throw await toApiError(res)
  if (!res.body) throw new ApiError('沒有收到串流內容', res.status)
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let full = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    full += decoder.decode(value, { stream: true })
    onChunk(full)
  }
  full += decoder.decode()
  onChunk(full)
  return full
}

export const fetchShareCard = (id: string) =>
  request<ShareResponse>(`/api/divinations/${id}/share`, post())
