import type { Metadata } from 'next'
import { IchingFlow } from '@/components/iching/iching-flow'

export const metadata: Metadata = {
  title: '易經・三錢起卦',
  description: '擲三枚銅錢六次，得本卦、變爻與之卦，附周易原文。',
}

export default function IchingPage() {
  return <IchingFlow />
}
