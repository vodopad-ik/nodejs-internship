export type OAuthProvider = 'google' | 'github';

export interface AuthUserSummary {
  id: string;
  email: string;
  displayName?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse extends AuthTokens {
  user: AuthUserSummary;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface SignUpPayload {
  email: string;
  password: string;
  username: string;
  displayName: string;
  birthday: string;
  avatarUrl?: string;
}
