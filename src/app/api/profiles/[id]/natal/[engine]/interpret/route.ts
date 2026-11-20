export const runtime = 'nodejs'

import { interpretNatal } from '@/server'
import { errorResponse, makeDeps } from '../../../../../shared'
import type { InterpretNatalResponse } from '../../../../../contracts'

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string; engine: string }> },
) {
  try {
    const { id, engine } = await params
    const result = await interpretNatal(makeDeps(), { profileId: id, engine })
    return Response.json(result satisfies InterpretNatalResponse)
  } catch (err) {
    return errorResponse(err)
  }
}
