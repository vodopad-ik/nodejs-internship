import { z } from 'zod';

export const MAX_COMMENT_LENGTH = 2200;

export const commentFormSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Comment cannot be empty.')
    .max(MAX_COMMENT_LENGTH, `Comment must not exceed ${MAX_COMMENT_LENGTH} characters.`),
});

export type CommentFormValues = z.infer<typeof commentFormSchema>;
