export const runtime = 'nodejs'

import {
  deleteProfileService,
  getProfileService,
  updateProfileService,
} from '@/server'
import { updateProfileRequestSchema, type ProfileResponse } from '../../contracts'
import { errorResponse, makeDeps, readJson } from '../../shared'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const result = getProfileService(makeDeps(), id)
    return Response.json(result satisfies ProfileResponse)
  } catch (err) {
    return errorResponse(err)
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params
    const body = updateProfileRequestSchema.parse(await readJson<unknown>(request))
    const result = updateProfileService(makeDeps(), id, body as never)
    return Response.json(result satisfies ProfileResponse)
  } catch (err) {
    return errorResponse(err)
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const result = deleteProfileService(makeDeps(), id)
    return Response.json(result)
  } catch (err) {
    return errorResponse(err)
  }
}
