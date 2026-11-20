
import { connection } from 'next/server'
import { castNatal, getNatalState } from '@/server'
import { errorResponse, makeDeps } from '../../../shared'
import type { CastNatalResponse, NatalStateResponse } from '../../../contracts'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connection()
    const { id } = await params
    const result = getNatalState(makeDeps(), { profileId: id })
    return Response.json(result satisfies NatalStateResponse)
  } catch (err) {
    return errorResponse(err)
  }
}

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const result = castNatal(makeDeps(), { profileId: id })
    return Response.json(result satisfies CastNatalResponse)
  } catch (err) {
    return errorResponse(err)
  }
}
