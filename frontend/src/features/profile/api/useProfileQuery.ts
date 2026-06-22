import { useQuery } from '@tanstack/react-query'

import { fetchProfile } from '@/entities/profile/api/profileApi'
import { useAuth } from '@/context/AuthContext'

import { profileQueryKeys } from './profileQueryKeys'

/**
 * Профиль с сервера. staleTime 60s — не дёргаем API на каждый переход между разделами.
 * Синхронизация displayName/avatarUrl в localStorage/шапку — в `useProfileAuthSync` (RootLayout).
 */
export function useProfileQuery() {
  const { accessToken } = useAuth()

  return useQuery({
    queryKey: profileQueryKeys.all,
    queryFn: fetchProfile,
    enabled: Boolean(accessToken),
    staleTime: 60 * 1000,
    refetchOnMount: true,
    refetchOnReconnect: true,
  })
}