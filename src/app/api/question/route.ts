export const runtime = 'nodejs'

import { askQuestion } from '@/server'
import { askQuestionRequestSchema, type AskQuestionResponse } from '../contracts'
import { errorResponse, makeDeps, readJson } from '../shared'

export async function POST(request: Request) {
  try {
    const body = askQuestionRequestSchema.parse(await readJson<unknown>(request))
    const result = await askQuestion(makeDeps(), { text: body.text })
    return Response.json(result satisfies AskQuestionResponse)
  } catch (err) {
    return errorResponse(err)
  }
}
