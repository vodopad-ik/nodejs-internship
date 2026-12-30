'use client';

import { PaginatedPostCollection } from '@/components/posts/paginated-post-collection';
import { postsApi } from '@/lib/api/posts.api';
import type { PostFilterParams } from '@/types/post.types';

const fetchMyCommentedPosts = (params: PostFilterParams) => postsApi.getMyCommentedPosts(params);

export default function CommentedPostsPage() {
  return (
    <PaginatedPostCollection
      heading="Commented posts"
      description="Posts where you have joined the conversation."
      emptyTitle="No commented posts yet"
      emptyDescription="Posts you comment on will show up here so you can easily find them again."
      emptyFilteredDescription={(mediaType) =>
        `None of your commented posts contain ${mediaType === 'image' ? 'photos' : 'videos'}.`
      }
      loadErrorFallback="Failed to load your commented posts."
      fetchPage={fetchMyCommentedPosts}
    />
  );
}
