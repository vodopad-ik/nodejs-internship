export const PROFILE_RECOVERY_WINDOW_DAYS = 30;
export const PROFILE_RECOVERY_WINDOW_MS = PROFILE_RECOVERY_WINDOW_DAYS * 24 * 60 * 60 * 1000;

export function calculateProfileRecoveryDeadline(deletedAt: Date): Date {
  return new Date(deletedAt.getTime() + PROFILE_RECOVERY_WINDOW_MS);
}

export function isProfileRecoveryExpired(deletedAt: Date, now: Date = new Date()): boolean {
  return now.getTime() - deletedAt.getTime() > PROFILE_RECOVERY_WINDOW_MS;
}
