import type { Metadata } from 'next'
import { QianDemo } from '@/components/qian/qian-demo'

export const metadata: Metadata = {
  title: '籤詩・擲筊抽籤',
  description: '先擲筊請示，搖籤筒抽籤，再擲筊確認，附觀音一百籤原文。',
}

export default function QianPage() {
  return <QianDemo />
}
