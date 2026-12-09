import { clientEnv } from '@/config/env';
import type {
  AuthResponse,
  AuthTokens,
  LoginPayload,
  OAuthProvider,
  SignUpPayload,
} from '@/types/auth.types';
import { httpClient } from './http-client';

export const authApi = {
  signUp(payload: SignUpPayload): Promise<AuthResponse> {
    return httpClient.post<AuthResponse>('/auth/signup', payload, {
      requiresAuth: false,
    });
  },

  login(payload: LoginPayload): Promise<AuthResponse> {
    return httpClient.post<AuthResponse>('/auth/login', payload, {
      requiresAuth: false,
    });
  },

  refresh(refreshToken: string): Promise<AuthTokens> {
    return httpClient.post<AuthTokens>(
      '/auth/refresh',
      { refreshToken },
      { requiresAuth: false },
    );
  },

  logout(refreshToken: string, accessToken?: string): Promise<{ success: boolean }> {
    return httpClient.post<{ success: boolean }>(
      '/auth/logout',
      { refreshToken },
      {
        requiresAuth: Boolean(accessToken),
        accessTokenOverride: accessToken,
      },
    );
  },

  getOAuthLoginUrl(provider: OAuthProvider): string {
    return `${clientEnv.apiBaseUrl}/auth/login/${provider}`;
  },
};
