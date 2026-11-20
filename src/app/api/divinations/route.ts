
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
  type Deps,
} from '@/server'
import type { Stage0 } from '@/llm/schemas'

/** Stage 0 失敗（含沒設定 LLM）不應讓建立失敗。 */
async function tryAskQuestion(deps: Deps, text: string): Promise<Stage0 | undefined> {
  try {
    return await askQuestion(deps, { text })
  } catch {
    return undefined
  }
}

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
    const stage0 = await tryAskQuestion(deps, body.text)
    const topic = body.topic ?? stage0?.topic ?? '其他'
    const timeframe = body.timeframe ?? stage0?.timeframe ?? '不限'
    const now = new Date()
    const question = {
      text: body.text,
      topic,
      timeframe,
      askedAt: now.toISOString(),
      latitude: body.place?.latitude ?? 25.03,
      longitude: body.place?.longitude ?? 121.56,
      timezone: body.place?.timezone ?? 'Asia/Taipei',
    }
    const result = createDivinationSession(deps, {
      question,
      focus: { topic, timeframe },
      seed: body.seed,
      profileId: body.profileId,
      rituals: body.rituals,
      understanding: stage0,
    })
    return Response.json(result satisfies CreateDivinationResponse)
  } catch (err) {
    return errorResponse(err)
  }
}
