'use client';

import { PaginatedPostCollection } from '@/components/posts/paginated-post-collection';
import type { PostFilterBarValue } from '@/components/posts/post-filter-bar';
import { postsApi } from '@/lib/api/posts.api';
import type { PostFilterParams } from '@/types/post.types';

const LIKED_DEFAULT_FILTERS: PostFilterBarValue = {
  sortBy: undefined,
  sortOrder: 'desc',
  mediaType: 'all',
};

const fetchMyLikedPosts = (params: PostFilterParams) => postsApi.getMyLikedPosts(params);

export default function LikedPostsPage() {
  return (
    <PaginatedPostCollection
      heading="Liked posts"
      description="Posts you have liked across Innogram."
      emptyTitle="No liked posts yet"
      emptyDescription="Tap the heart icon on any post to bookmark it here."
      emptyFilteredDescription={(mediaType) =>
        `None of your liked posts contain ${mediaType === 'image' ? 'photos' : 'videos'}.`
      }
      loadErrorFallback="Failed to load your liked posts."
      fetchPage={fetchMyLikedPosts}
      defaultFilterValue={LIKED_DEFAULT_FILTERS}
      defaultSortLabel="Date liked"
    />
  );
}
