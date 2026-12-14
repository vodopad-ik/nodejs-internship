export const APP_ROUTES = {
  HOME: '/',
  FEED: '/feed',
  SEARCH: '/search',
  CHATS: '/chats',
  NOTIFICATIONS: '/notifications',
  PROFILE: '/profile',
  PROFILE_EDIT: '/settings/profile',
  LOGIN: '/login',
  SIGNUP: '/signup',
  AUTH_CALLBACK: '/auth/callback',
  profileByUsername: (username: string) => `/profile/${encodeURIComponent(username)}`,
} as const;
