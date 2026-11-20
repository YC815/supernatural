import type { Metadata } from 'next'
import { Suspense } from 'react'
import { EditProfile } from '@/components/profile/profile-editor'
import { ListSkeleton } from '@/components/profile/status'

export const metadata: Metadata = {
  title: '編輯個人檔案',
}

export default function EditProfilePage({ params }: PageProps<'/profiles/[id]/edit'>) {
  return (
    <Suspense fallback={<ListSkeleton rows={4} label="載入個人檔案中" />}>
      {params.then(({ id }) => (
        <EditProfile id={id} />
      ))}
    </Suspense>
  )
}
