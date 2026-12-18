export const AVATAR_ACCEPTED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export const AVATAR_ACCEPT_ATTRIBUTE = AVATAR_ACCEPTED_MIME_TYPES.join(',');

export const MAX_AVATAR_FILE_SIZE_MB = 15;
export const MAX_AVATAR_FILE_SIZE_BYTES = MAX_AVATAR_FILE_SIZE_MB * 1024 * 1024;

export function validateAvatarFile(file: File): string | null {
  const isAllowedType = (AVATAR_ACCEPTED_MIME_TYPES as readonly string[]).includes(file.type);
  if (!isAllowedType) {
    return 'Please choose a JPG, PNG, or WebP image.';
  }

  if (file.size > MAX_AVATAR_FILE_SIZE_BYTES) {
    return `Image size must not exceed ${MAX_AVATAR_FILE_SIZE_MB} MB.`;
  }

  return null;
}
