import type { CreateDivinationRequest, CreateDivinationResponse } from '@/app/api/contracts'

async function errorMessage(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { error?: unknown }
    if (typeof body.error === 'string') return body.error
  } catch {
    // 不是 JSON，用狀態碼說明
  }
  return `伺服器回應 ${res.status}`
}

/** 建立一次占卜，回傳新紀錄的 id。 */
export async function createDivination(request: CreateDivinationRequest): Promise<string> {
  const res = await fetch('/api/divinations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  })
  if (!res.ok) throw new Error(await errorMessage(res))
  const data = (await res.json()) as CreateDivinationResponse
  return data.id
}
