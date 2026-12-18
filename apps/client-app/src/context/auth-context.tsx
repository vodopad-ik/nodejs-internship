'use client';

import { assetsApi } from '@/lib/api/assets.api';
import { authApi } from '@/lib/api/auth.api';
import { profilesApi } from '@/lib/api/profiles.api';
import { tokenStorage } from '@/lib/api/token-storage';
import type { AuthTokens, LoginPayload, SignUpPayload } from '@/types/auth.types';
import type { MyProfileData } from '@/types/profile.types';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface AuthContextValue {
  status: AuthStatus;
  account: MyProfileData | null;
  isAuthenticated: boolean;
  isDeletedPendingRecovery: boolean;
  login: (payload: LoginPayload) => Promise<MyProfileData>;
  signUp: (payload: SignUpPayload, avatarFile?: File | null) => Promise<MyProfileData>;
  completeOAuthLogin: (tokens: AuthTokens) => Promise<MyProfileData>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<MyProfileData | null>;
  setAccount: (nextAccount: MyProfileData | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [account, setAccount] = useState<MyProfileData | null>(null);

  const hydrateSession = useCallback(async (): Promise<MyProfileData | null> => {
    const tokens = tokenStorage.getTokens();
    if (!tokens) {
      setAccount(null);
      setStatus('unauthenticated');
      return null;
    }

    try {
      const profileData = await profilesApi.getMe();
      setAccount(profileData);
      setStatus('authenticated');
      return profileData;
    } catch {
      tokenStorage.clearTokens();
      setAccount(null);
      setStatus('unauthenticated');
      return null;
    }
  }, []);

  useEffect(() => {
    void hydrateSession();
  }, [hydrateSession]);

  useEffect(() => {
    return tokenStorage.subscribe((tokens) => {
      if (!tokens) {
        setAccount(null);
        setStatus('unauthenticated');
      }
    });
  }, []);

  const login = useCallback(async (payload: LoginPayload): Promise<MyProfileData> => {
    const authResponse = await authApi.login(payload);
    tokenStorage.setTokens({
      accessToken: authResponse.accessToken,
      refreshToken: authResponse.refreshToken,
    });

    try {
      const profileData = await profilesApi.getMe();
      setAccount(profileData);
      setStatus('authenticated');
      return profileData;
    } catch (error) {
      tokenStorage.clearTokens();
      setAccount(null);
      setStatus('unauthenticated');
      throw error;
    }
  }, []);

  const signUp = useCallback(
    async (payload: SignUpPayload, avatarFile?: File | null): Promise<MyProfileData> => {
      const authResponse = await authApi.signUp(payload);
      tokenStorage.setTokens({
        accessToken: authResponse.accessToken,
        refreshToken: authResponse.refreshToken,
      });

      let updatedWithAvatar: MyProfileData | null = null;
      if (avatarFile) {
        try {
          const uploadedAssets = await assetsApi.uploadFiles(
            [avatarFile],
            authResponse.accessToken,
          );
          const avatarUrl = uploadedAssets[0]?.filePath;
          if (avatarUrl) {
            updatedWithAvatar = await profilesApi.updateMe({ avatarUrl }, authResponse.accessToken);
          }
        } catch {
          // Account is already registered; fall back to hydrating profile without locking out the user
        }
      }

      try {
        const profileData = updatedWithAvatar ?? (await profilesApi.getMe());
        setAccount(profileData);
        setStatus('authenticated');
        return profileData;
      } catch (error) {
        tokenStorage.clearTokens();
        setAccount(null);
        setStatus('unauthenticated');
        throw error;
      }
    },
    [],
  );

  const completeOAuthLogin = useCallback(async (tokens: AuthTokens): Promise<MyProfileData> => {
    tokenStorage.setTokens(tokens);

    try {
      const profileData = await profilesApi.getMe();
      setAccount(profileData);
      setStatus('authenticated');
      return profileData;
    } catch (error) {
      tokenStorage.clearTokens();
      setAccount(null);
      setStatus('unauthenticated');
      throw error;
    }
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    const tokens = tokenStorage.getTokens();
    try {
      if (tokens?.refreshToken) {
        await authApi.logout(tokens.refreshToken, tokens.accessToken);
      }
    } catch {
      // Clear local session regardless of network or expired token errors
    } finally {
      tokenStorage.clearTokens();
      setAccount(null);
      setStatus('unauthenticated');
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      account,
      isAuthenticated: status === 'authenticated' && account !== null,
      isDeletedPendingRecovery: Boolean(account?.profile.deletedAt),
      login,
      signUp,
      completeOAuthLogin,
      logout,
      refreshProfile: hydrateSession,
      setAccount,
    }),
    [status, account, login, signUp, completeOAuthLogin, logout, hydrateSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
