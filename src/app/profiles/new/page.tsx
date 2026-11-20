import type { Metadata } from 'next'
import { NewProfile } from '@/components/profile/profile-editor'

export const metadata: Metadata = {
  title: '新增個人檔案',
}

export default function NewProfilePage() {
  return <NewProfile />
}
