import type { Metadata } from 'next'
import { AskFlow } from '@/components/ask/ask-flow'

export const metadata: Metadata = {
  title: '問事',
  description: '打一個問題，五套卜卦術數自動起卦，再由 LLM 整合成一個答案。',
}

export default function AskPage() {
  return <AskFlow />
}
