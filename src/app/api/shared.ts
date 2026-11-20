import { BadRequestError, NotFoundError, type Deps } from '@/server'
import { getDb } from '@/db'

export function makeDeps(overrides: Partial<Deps> = {}): Deps {
  return {
    db: getDb(),
    ...overrides,
  }
}

export function errorResponse(err: unknown): Response {
  if (err instanceof NotFoundError) {
    return Response.json({ error: err.message }, { status: 404 })
  }
  if (err instanceof BadRequestError) {
    return Response.json({ error: err.message }, { status: 400 })
  }
  if (err instanceof Error && err.message.startsWith('缺少環境變數')) {
    return Response.json({ error: err.message }, { status: 503 })
  }
  if (err instanceof Error && err.message.includes('LLM_PROVIDER')) {
    return Response.json({ error: err.message }, { status: 503 })
  }
  console.error(err)
  return Response.json(
    { error: err instanceof Error ? err.message : '伺服器錯誤' },
    { status: 500 },
  )
}

export async function readJson<T>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T
  } catch {
    throw new BadRequestError('無效的 JSON body')
  }
}


