export const runtime = 'nodejs'

import { integrateDivination } from '@/server'
import { errorResponse, makeDeps } from '../../../shared'
import type { IntegrateResponse } from '../../../contracts'

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const result = await integrateDivination(makeDeps(), { id })
    return Response.json(result satisfies IntegrateResponse)
  } catch (err) {
    return errorResponse(err)
  }
}
