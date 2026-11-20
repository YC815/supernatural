import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ListSkeleton } from '@/components/profile/status'
import { NatalView } from '@/components/profile/natal-view'

export const metadata: Metadata = {
  title: '命盤',
}

// params 是 runtime 資料：cacheComponents 下要放在 Suspense 裡讀。
export default function ProfileDetailPage({ params }: PageProps<'/profiles/[id]'>) {
  return (
    <Suspense fallback={<ListSkeleton rows={4} label="載入命盤中" />}>
      {params.then(({ id }) => (
        <NatalView id={id} />
      ))}
    </Suspense>
  )
}
