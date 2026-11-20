import type { CreateDivinationRequest, CreateDivinationResponse } from '@/app/api/contracts'

const MSG_OFFLINE = '連不上伺服器，看一下網路再試一次。'
const MSG_BUSY = '伺服器現在比較忙，等一下再試一次。'
const MSG_OTHER = '這次沒排成功，再試一次看看。'

/** 原始訊息只進 console，使用者只看分類後的人話。 */
async function failureMessage(res: Response): Promise<string> {
  let raw = `HTTP ${res.status}`
  try {
    const body = (await res.json()) as { error?: unknown }
    if (typeof body.error === 'string') raw = body.error
  } catch {
    // 不是 JSON，沿用狀態碼
  }
  console.error('[ask] 建立占卜失敗', res.status, raw)
  return res.status === 429 || res.status >= 500 ? MSG_BUSY : MSG_OTHER
}

/** 建立一次占卜，回傳新紀錄的 id。signal 中止時會丟出 AbortError。 */
export async function createDivination(
  request: CreateDivinationRequest,
  signal?: AbortSignal,
): Promise<string> {
  let res: Response
  try {
    res = await fetch('/api/divinations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal,
    })
  } catch (err) {
    if (signal?.aborted) throw err
    console.error('[ask] 連線失敗', err)
    throw new Error(MSG_OFFLINE)
  }
  if (!res.ok) throw new Error(await failureMessage(res))
  const data = (await res.json()) as CreateDivinationResponse
  return data.id
}
