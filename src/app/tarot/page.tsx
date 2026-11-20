import type { Metadata } from 'next'
import { TarotDemo } from '@/components/tarot/tarot-demo'

export const metadata: Metadata = {
  title: '塔羅・逐張抽牌',
  description: '從洗好的牌堆逐張點選，依牌陣位置翻牌，附 Waite 原文。',
}

export default function TarotPage() {
  return <TarotDemo />
}
