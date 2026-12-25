export const AVATAR_ACCEPTED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export const AVATAR_ACCEPT_ATTRIBUTE = AVATAR_ACCEPTED_MIME_TYPES.join(',');

export const MAX_UPLOAD_FILE_SIZE_MB = 15;
export const MAX_UPLOAD_FILE_SIZE_BYTES = MAX_UPLOAD_FILE_SIZE_MB * 1024 * 1024;

export const MAX_AVATAR_FILE_SIZE_MB = MAX_UPLOAD_FILE_SIZE_MB;
export const MAX_AVATAR_FILE_SIZE_BYTES = MAX_UPLOAD_FILE_SIZE_BYTES;

export const POST_MEDIA_ACCEPTED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
] as const;
export const POST_MEDIA_ACCEPT_ATTRIBUTE = POST_MEDIA_ACCEPTED_MIME_TYPES.join(',');

export const MIN_POST_MEDIA_FILES = 1;
export const MAX_POST_MEDIA_FILES = 10;
export const MAX_POST_CAPTION_LENGTH = 2200;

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

export function validatePostMediaFile(file: File): string | null {
  const isAllowedType = (POST_MEDIA_ACCEPTED_MIME_TYPES as readonly string[]).includes(file.type);
  if (!isAllowedType) {
    return `"${file.name}" has an unsupported format. Allowed formats: JPG, PNG, WebP, or MP4.`;
  }

  if (file.size > MAX_UPLOAD_FILE_SIZE_BYTES) {
    return `"${file.name}" exceeds the ${MAX_UPLOAD_FILE_SIZE_MB} MB size limit.`;
  }

  return null;
}

export function isVideoAsset(fileType?: string | null, filePath?: string | null): boolean {
  if (fileType && fileType.toLowerCase().startsWith('video/')) {
    return true;
  }
  if (filePath && /\.mp4(\?|$)/i.test(filePath)) {
    return true;
  }
  return false;
}
