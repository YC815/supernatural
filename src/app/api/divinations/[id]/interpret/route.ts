export const runtime = 'nodejs'

import { interpretDivination } from '@/server'
import { interpretRequestSchema, type InterpretResponse } from '../../../contracts'
import { errorResponse, makeDeps, readJson } from '../../../shared'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params
    const body = interpretRequestSchema.parse(await readJson<unknown>(request))
    const result = await interpretDivination(makeDeps(), { id, engine: body.engine })
    return Response.json(result satisfies InterpretResponse)
  } catch (err) {
    return errorResponse(err)
  }
}
