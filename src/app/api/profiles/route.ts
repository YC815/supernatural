export const runtime = 'nodejs'

import {
  createProfileService,
  listProfilesService,
} from '@/server'
import {
  createProfileRequestSchema,
  type CreateProfileRequest,
  type ProfileListResponse,
  type ProfileResponse,
} from '../contracts'
import { errorResponse, makeDeps, readJson } from '../shared'

export async function GET() {
  try {
    const result = listProfilesService(makeDeps())
    return Response.json(result satisfies ProfileListResponse)
  } catch (err) {
    return errorResponse(err)
  }
}

export async function POST(request: Request) {
  try {
    const body = createProfileRequestSchema.parse(await readJson<CreateProfileRequest>(request))
    const result = createProfileService(makeDeps(), {
      name: body.name,
      rawBirth: body.rawBirth as never,
      birth: body.birth as never,
    })
    return Response.json(result satisfies ProfileResponse)
  } catch (err) {
    return errorResponse(err)
  }
}
