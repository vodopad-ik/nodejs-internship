import { clientEnv } from '@/config/env';
import type { AuthTokens } from '@/types/auth.types';
import { ApiClientError } from './api-error';
import { tokenStorage } from './token-storage';

export interface HttpRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  requiresAuth?: boolean;
  accessTokenOverride?: string;
}

let activeRefreshPromise: Promise<AuthTokens | null> | null = null;

async function parseResponseBody(response: Response): Promise<unknown> {
  const contentType = response.headers.get('content-type') || '';
  if (response.status === 204 || !contentType.includes('application/json')) {
    return null;
  }
  return response.json().catch(() => null);
}

async function refreshSessionTokens(): Promise<AuthTokens | null> {
  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  activeRefreshPromise = (async () => {
    const refreshToken = tokenStorage.getRefreshToken();
    if (!refreshToken) {
      tokenStorage.clearTokens();
      return null;
    }

    try {
      const response = await fetch(`${clientEnv.apiBaseUrl}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        tokenStorage.clearTokens();
        return null;
      }

      const data = (await response.json()) as Partial<AuthTokens>;
      if (!data.accessToken || !data.refreshToken) {
        tokenStorage.clearTokens();
        return null;
      }

      const nextTokens: AuthTokens = {
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      };
      tokenStorage.setTokens(nextTokens);
      return nextTokens;
    } catch {
      tokenStorage.clearTokens();
      return null;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

async function executeRequest<T>(
  path: string,
  options: HttpRequestOptions = {},
  isRetry = false,
): Promise<T> {
  const { body, requiresAuth = true, accessTokenOverride, headers, ...restInit } = options;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${clientEnv.apiBaseUrl}${normalizedPath}`;

  const requestHeaders = new Headers(headers);
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  if (!isFormData && body !== undefined && !requestHeaders.has('Content-Type')) {
    requestHeaders.set('Content-Type', 'application/json');
  }

  if (requiresAuth) {
    const token = accessTokenOverride ?? tokenStorage.getAccessToken();
    if (token) {
      requestHeaders.set('Authorization', `Bearer ${token}`);
    }
  }

  const serializedBody: BodyInit | undefined = isFormData
    ? body
    : body !== undefined
      ? JSON.stringify(body)
      : undefined;

  const response = await fetch(url, {
    ...restInit,
    headers: requestHeaders,
    body: serializedBody,
  });

  if (response.status === 401 && requiresAuth && !isRetry && !accessTokenOverride) {
    const refreshed = await refreshSessionTokens();
    if (refreshed) {
      return executeRequest<T>(path, options, true);
    }
  }

  const payload = await parseResponseBody(response);

  if (!response.ok) {
    throw ApiClientError.fromPayload(response.status, payload);
  }

  return payload as T;
}

export const httpClient = {
  get<T>(path: string, options?: Omit<HttpRequestOptions, 'method' | 'body'>): Promise<T> {
    return executeRequest<T>(path, { ...options, method: 'GET' });
  },

  post<T>(path: string, body?: unknown, options?: Omit<HttpRequestOptions, 'method' | 'body'>): Promise<T> {
    return executeRequest<T>(path, { ...options, method: 'POST', body });
  },

  patch<T>(path: string, body?: unknown, options?: Omit<HttpRequestOptions, 'method' | 'body'>): Promise<T> {
    return executeRequest<T>(path, { ...options, method: 'PATCH', body });
  },

  delete<T>(path: string, options?: Omit<HttpRequestOptions, 'method'>): Promise<T> {
    return executeRequest<T>(path, { ...options, method: 'DELETE' });
  },
};
