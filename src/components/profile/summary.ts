import type { ProfileResponse } from '@/app/api/contracts'
import { formatCoords } from './logic'

/** 「1990-05-17 08:30」或「1990-05-17（時辰不詳）」。 */
export function birthMoment(profile: ProfileResponse): string {
  const { date, time, calendar } = profile.rawBirth
  const when = time ? `${date} ${time}` : `${date}（時辰不詳）`
  return calendar === 'lunar' ? `${when}・以農曆輸入` : when
}

export function birthPlace(profile: ProfileResponse): string {
  const { city, latitude, longitude } = profile.rawBirth
  return `${city}（${formatCoords(latitude, longitude)}）`
}

export const genderLabel = (gender: 'male' | 'female') => (gender === 'male' ? '男' : '女')
