
import { connection } from 'next/server'
import {
  createProfileService,
  listProfilesService,
} from '@/server'
import {
  createProfileRequestSchema,
  type ProfileListResponse,
  type ProfileResponse,
} from '../contracts'
import { errorResponse, makeDeps } from '../shared'
import { parseBody } from './parse'

export async function GET() {
  try {
    await connection()
    const result = listProfilesService(makeDeps())
    return Response.json(result satisfies ProfileListResponse)
  } catch (err) {
    return errorResponse(err)
  }
}

export async function POST(request: Request) {
  try {
    const body = await parseBody(request, createProfileRequestSchema)
    const result = createProfileService(makeDeps(), {
      name: body.name,
      rawBirth: body.rawBirth,
      birth: body.birth,
    })
    return Response.json(result satisfies ProfileResponse)
  } catch (err) {
    return errorResponse(err)
  }
}
