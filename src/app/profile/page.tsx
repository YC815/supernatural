import type { Metadata } from 'next'
import { ProfileDemo } from '@/components/profile/profile-demo'

export const metadata: Metadata = {
  title: '個人檔案',
  description: '填出生資料：日期、時間、出生地與性別，並預覽夏令時與真太陽時換算。',
}

export default function ProfilePage() {
  return <ProfileDemo />
}
