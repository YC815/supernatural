import type { Metadata } from 'next'
import { HistoryList } from '@/components/history/history-list'

export const metadata: Metadata = {
  title: '紀錄',
  description: '過去問過的事，可回頭查看或刪除。',
}

export default function HistoryPage() {
  return <HistoryList />
}
