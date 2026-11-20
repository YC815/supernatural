export const runtime = 'nodejs'

import { createTextStreamResponse, toTextStream } from 'ai'
import { followUpDivination } from '@/server'
import { followupRequestSchema } from '../../../contracts'
import { errorResponse, makeDeps, readJson } from '../../../shared'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params
    const body = followupRequestSchema.parse(await readJson<unknown>(request))
    const deps = makeDeps()
    const result = followUpDivination(deps, { id, message: body.message })
    const stream = toTextStream({ stream: result.stream })
    return createTextStreamResponse({ stream })
  } catch (err) {
    return errorResponse(err)
  }
}
