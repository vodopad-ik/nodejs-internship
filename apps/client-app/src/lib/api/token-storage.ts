import type { AuthTokens } from '@/types/auth.types';

const ACCESS_TOKEN_KEY = 'innogram.access_token';
const REFRESH_TOKEN_KEY = 'innogram.refresh_token';

type TokenChangeListener = (tokens: AuthTokens | null) => void;

const listeners = new Set<TokenChangeListener>();

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

function notifyListeners(tokens: AuthTokens | null): void {
  listeners.forEach((listener) => {
    listener(tokens);
  });
}

export const tokenStorage = {
  getAccessToken(): string | null {
    if (!isBrowser()) {
      return null;
    }
    return window.localStorage.getItem(ACCESS_TOKEN_KEY);
  },

  getRefreshToken(): string | null {
    if (!isBrowser()) {
      return null;
    }
    return window.localStorage.getItem(REFRESH_TOKEN_KEY);
  },

  getTokens(): AuthTokens | null {
    const accessToken = this.getAccessToken();
    const refreshToken = this.getRefreshToken();
    if (!accessToken || !refreshToken) {
      return null;
    }
    return { accessToken, refreshToken };
  },

  setTokens(tokens: AuthTokens): void {
    if (!isBrowser()) {
      return;
    }
    window.localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
    window.localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
    notifyListeners(tokens);
  },

  clearTokens(): void {
    if (!isBrowser()) {
      return;
    }
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
    notifyListeners(null);
  },

  subscribe(listener: TokenChangeListener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
