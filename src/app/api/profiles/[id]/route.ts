
import { connection } from 'next/server'
import {
  deleteProfileService,
  getProfileService,
  updateProfileService,
} from '@/server'
import { updateProfileRequestSchema, type ProfileResponse } from '../../contracts'
import { errorResponse, makeDeps } from '../../shared'
import { parseBody } from '../parse'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connection()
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
    const body = await parseBody(request, updateProfileRequestSchema)
    const result = updateProfileService(makeDeps(), id, body)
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
