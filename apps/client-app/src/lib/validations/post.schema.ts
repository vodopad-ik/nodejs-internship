import { MAX_POST_CAPTION_LENGTH } from '@/constants/media.constants';
import { z } from 'zod';

export const postCaptionFormSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Caption cannot be empty.')
    .max(MAX_POST_CAPTION_LENGTH, `Caption must not exceed ${MAX_POST_CAPTION_LENGTH} characters.`),
});

export type PostCaptionFormValues = z.infer<typeof postCaptionFormSchema>;
