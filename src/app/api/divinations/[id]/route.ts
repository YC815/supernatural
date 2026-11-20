export const runtime = 'nodejs'

import { deleteDivinationService, getDivinationService } from '@/server'
import type { DivinationDetailResponse } from '../../contracts'
import { errorResponse, makeDeps } from '../../shared'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const result = getDivinationService(makeDeps(), id)
    return Response.json(result as DivinationDetailResponse)
  } catch (err) {
    return errorResponse(err)
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const result = deleteDivinationService(makeDeps(), id)
    return Response.json(result)
  } catch (err) {
    return errorResponse(err)
  }
}
