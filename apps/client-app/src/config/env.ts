const DEFAULT_API_URL = 'http://localhost:3000';
const DEFAULT_WS_URL = 'http://localhost:3000';

export const clientEnv = {
  apiBaseUrl: (process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL).replace(/\/+$/, ''),
  wsBaseUrl: (process.env.NEXT_PUBLIC_WS_URL || DEFAULT_WS_URL).replace(/\/+$/, ''),
} as const;
