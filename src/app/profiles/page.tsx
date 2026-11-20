import type { Metadata } from 'next'
import { ProfileList } from '@/components/profile/profile-list'

export const metadata: Metadata = {
  title: '個人檔案',
  description: '管理出生資料：可存多份，幫朋友排八字、紫微、星盤與生命靈數。',
}

export default function ProfilesPage() {
  return <ProfileList />
}
