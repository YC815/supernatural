import { integrateNatal } from '@/server'
import { errorResponse, makeDeps } from '../../../../shared'
import type { IntegrateNatalResponse } from '../../../../contracts'

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const result = await integrateNatal(makeDeps(), { profileId: id })
    return Response.json(result satisfies IntegrateNatalResponse)
  } catch (err) {
    return errorResponse(err)
  }
}
