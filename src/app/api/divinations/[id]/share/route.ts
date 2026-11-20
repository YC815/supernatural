import { shareDivination } from '@/server'
import { errorResponse, makeDeps } from '../../../shared'
import type { ShareResponse } from '../../../contracts'

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const result = await shareDivination(makeDeps(), { id })
    return Response.json(result satisfies ShareResponse)
  } catch (err) {
    return errorResponse(err)
  }
}
