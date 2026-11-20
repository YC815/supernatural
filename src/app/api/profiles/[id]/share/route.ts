import { shareProfile } from '@/server'
import { errorResponse, makeDeps } from '../../../shared'
import type { PersonaResponse } from '../../../contracts'

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const result = await shareProfile(makeDeps(), { profileId: id })
    return Response.json(result satisfies PersonaResponse)
  } catch (err) {
    return errorResponse(err)
  }
}
