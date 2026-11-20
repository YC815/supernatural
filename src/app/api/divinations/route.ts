export const runtime = 'nodejs'

import type { NextRequest } from 'next/server'
import {
  createDivinationRequestSchema,
  type CreateDivinationResponse,
  type DivinationListResponse,
} from '../contracts'
import { errorResponse, makeDeps, readJson } from '../shared'
import {
  askQuestion,
  createDivinationSession,
  listDivinationsService,
} from '@/server'

export async function GET(request: NextRequest) {
  try {
    const profileId = request.nextUrl.searchParams.get('profileId') ?? undefined
    const result = listDivinationsService(makeDeps(), profileId ? { profileId } : {})
    return Response.json(result satisfies DivinationListResponse)
  } catch (err) {
    return errorResponse(err)
  }
}

export async function POST(request: Request) {
  try {
    const body = createDivinationRequestSchema.parse(await readJson<unknown>(request))
    const deps = makeDeps()
    const stage0 = await askQuestion(deps, { text: body.text })
    const now = new Date()
    const question = {
      text: body.text,
      topic: stage0.topic,
      timeframe: stage0.timeframe,
      askedAt: now.toISOString(),
      latitude: body.place?.latitude ?? 25.03,
      longitude: body.place?.longitude ?? 121.56,
      timezone: body.place?.timezone ?? 'Asia/Taipei',
    }
    const seed = crypto.randomUUID()
    const result = createDivinationSession(deps, {
      question,
      focus: { topic: stage0.topic, timeframe: stage0.timeframe },
      seed,
      profileId: body.profileId,
      rituals: body.rituals,
      understanding: stage0,
    })
    return Response.json(result satisfies CreateDivinationResponse)
  } catch (err) {
    return errorResponse(err)
  }
}
