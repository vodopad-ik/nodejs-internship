import type { CommentItem, CreateCommentPayload } from '@/types/comment.types';
import type { PaginatedResponse, PaginationParams } from '@/types/pagination.types';
import { httpClient } from './http-client';
import { buildQueryString } from './query-string';

export const commentsApi = {
  getByPost(postId: string, params?: PaginationParams): Promise<PaginatedResponse<CommentItem>> {
    return httpClient.get<PaginatedResponse<CommentItem>>(
      `/posts/${encodeURIComponent(postId)}/comments${buildQueryString(params)}`,
    );
  },

  create(postId: string, payload: CreateCommentPayload): Promise<CommentItem> {
    return httpClient.post<CommentItem>(`/posts/${encodeURIComponent(postId)}/comments`, payload);
  },
};
