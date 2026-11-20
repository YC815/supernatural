export const runtime = 'nodejs'

import { castNatal } from '@/server'
import { errorResponse, makeDeps } from '../../../shared'
import type { CastNatalResponse } from '../../../contracts'

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const result = castNatal(makeDeps(), { profileId: id })
    return Response.json(result satisfies CastNatalResponse)
  } catch (err) {
    return errorResponse(err)
  }
}
