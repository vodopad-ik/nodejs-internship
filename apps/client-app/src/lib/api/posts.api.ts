import type { PaginatedResponse, PaginationParams } from '@/types/pagination.types';
import type {
  CreatePostPayload,
  PostActionMessageResponse,
  PostFilterParams,
  PostItem,
  PostLikeUserItem,
  SearchPostsParams,
  UpdatePostPayload,
} from '@/types/post.types';
import { httpClient } from './http-client';
import { buildQueryString } from './query-string';

export const postsApi = {
  getFeed(params?: PostFilterParams): Promise<PaginatedResponse<PostItem>> {
    return httpClient.get<PaginatedResponse<PostItem>>(`/posts/feed${buildQueryString(params)}`);
  },

  searchPosts(params: SearchPostsParams): Promise<PaginatedResponse<PostItem>> {
    return httpClient.get<PaginatedResponse<PostItem>>(
      `/posts/search${buildQueryString({ ...params, query: params.query.trim() })}`,
    );
  },

  getMyPosts(): Promise<PostItem[]> {
    return httpClient.get<PostItem[]>('/posts/my');
  },

  getMyArchivedPosts(): Promise<PostItem[]> {
    return httpClient.get<PostItem[]>('/posts/my/archived');
  },

  getMyLikedPosts(params?: PostFilterParams): Promise<PaginatedResponse<PostItem>> {
    return httpClient.get<PaginatedResponse<PostItem>>(
      `/posts/my/liked${buildQueryString(params)}`,
    );
  },

  getMyCommentedPosts(params?: PostFilterParams): Promise<PaginatedResponse<PostItem>> {
    return httpClient.get<PaginatedResponse<PostItem>>(
      `/posts/my/commented${buildQueryString(params)}`,
    );
  },

  getById(postId: string): Promise<PostItem> {
    return httpClient.get<PostItem>(`/posts/${encodeURIComponent(postId)}`);
  },

  create(payload: CreatePostPayload): Promise<PostItem> {
    return httpClient.post<PostItem>('/posts', payload);
  },

  update(postId: string, payload: UpdatePostPayload): Promise<PostItem> {
    return httpClient.patch<PostItem>(`/posts/${encodeURIComponent(postId)}`, payload);
  },

  remove(postId: string): Promise<void> {
    return httpClient.delete<void>(`/posts/${encodeURIComponent(postId)}`);
  },

  archive(postId: string): Promise<PostItem> {
    return httpClient.patch<PostItem>(`/posts/${encodeURIComponent(postId)}/archive`);
  },

  unarchive(postId: string): Promise<PostItem> {
    return httpClient.patch<PostItem>(`/posts/${encodeURIComponent(postId)}/unarchive`);
  },

  like(postId: string): Promise<PostActionMessageResponse> {
    return httpClient.post<PostActionMessageResponse>(`/posts/${encodeURIComponent(postId)}/like`);
  },

  unlike(postId: string): Promise<PostActionMessageResponse> {
    return httpClient.delete<PostActionMessageResponse>(
      `/posts/${encodeURIComponent(postId)}/like`,
    );
  },

  getPostLikes(
    postId: string,
    params?: PaginationParams,
  ): Promise<PaginatedResponse<PostLikeUserItem>> {
    return httpClient.get<PaginatedResponse<PostLikeUserItem>>(
      `/posts/${encodeURIComponent(postId)}/likes${buildQueryString(params)}`,
    );
  },
};
