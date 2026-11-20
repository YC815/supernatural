import type { z } from 'zod'
import { BadRequestError } from '@/server'
import { readJson } from '../shared'

/** 讀 body 並驗證；不合法丟 BadRequestError（→ 400），訊息帶欄位路徑。 */
export async function parseBody<T extends z.ZodType>(request: Request, schema: T): Promise<z.infer<T>> {
  const result = schema.safeParse(await readJson<unknown>(request))
  if (result.success) return result.data
  const detail = result.error.issues.map((i) => `${i.path.join('.') || '(body)'}：${i.message}`).join('；')
  throw new BadRequestError(`請求內容不合法：${detail}`)
}
