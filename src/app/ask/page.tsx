import type { Metadata } from 'next'
import { AskFlow } from '@/components/ask/ask-flow'

export const metadata: Metadata = {
  title: '問事',
  description: '提出一個問題，依序完成易經、塔羅、籤詩的儀式，再由五套卜卦術數與 LLM 整合解讀。',
}

export default function AskPage() {
  return <AskFlow />
}
