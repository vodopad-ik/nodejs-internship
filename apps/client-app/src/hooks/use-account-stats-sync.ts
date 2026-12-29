'use client';

import { useAuth } from '@/context/auth-context';
import { profilesApi } from '@/lib/api/profiles.api';
import { useCallback } from 'react';

/**
 * Re-fetches the current account (profile + stats) after content mutations.
 * Unlike `refreshProfile`, a failed request never clears the session — stale stats are acceptable.
 */
export function useAccountStatsSync(): () => Promise<void> {
  const { setAccount } = useAuth();

  return useCallback(async () => {
    try {
      const freshAccount = await profilesApi.getMe();
      setAccount(freshAccount);
    } catch {
      // Keep the current account snapshot; stats will refresh on the next successful request
    }
  }, [setAccount]);
}
