import { z } from 'zod';
import { isValidBirthDate } from './auth.schema';

export const MAX_BIO_LENGTH = 500;
export const MAX_DISPLAY_NAME_LENGTH = 100;

export const updateProfileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, 'Display name is required')
    .max(
      MAX_DISPLAY_NAME_LENGTH,
      `Display name must not exceed ${MAX_DISPLAY_NAME_LENGTH} characters`,
    ),
  bio: z.string().max(MAX_BIO_LENGTH, `Bio must not exceed ${MAX_BIO_LENGTH} characters`),
  birthday: z.string().refine((value) => value === '' || isValidBirthDate(value), {
    message: 'Enter a valid date of birth (cannot be in the future)',
  }),
  isPublic: z.boolean(),
});

export type UpdateProfileFormValues = z.infer<typeof updateProfileSchema>;
