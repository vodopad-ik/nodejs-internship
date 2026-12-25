import type { UploadedAsset } from './asset.types';
import type { PaginationParams } from './pagination.types';

export type PostSortBy = 'updatedAt' | 'createdAt' | 'likesCount' | 'commentsCount';
export type SortOrder = 'desc' | 'asc';
export type PostMediaFilter = 'all' | 'image' | 'video';

export interface PostFilterParams extends PaginationParams {
  sortBy?: PostSortBy;
  sortOrder?: SortOrder;
  mediaType?: PostMediaFilter;
}

export interface SearchPostsParams extends PostFilterParams {
  query: string;
}

export interface PostAuthorProfile {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  isPublic: boolean;
}

export interface PostAssetRelation {
  postId: string;
  assetId: string;
  orderIndex: number;
  asset: UploadedAsset;
}

export interface PostItem {
  id: string;
  profileId: string;
  content: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  profile: PostAuthorProfile;
  postAssets: PostAssetRelation[];
  likesCount: number;
  commentsCount: number;
  isLiked: boolean;
}

export interface CreatePostPayload {
  content: string;
  assetIds: string[];
}

export interface UpdatePostPayload {
  content?: string;
  assetIds?: string[];
}

export interface PostActionMessageResponse {
  message: string;
}

export interface PostLikeUserItem {
  postId: string;
  profileId: string;
  createdAt: string;
  profile: {
    id: string;
    username: string;
    displayName: string | null;
    avatarUrl: string | null;
  };
}
