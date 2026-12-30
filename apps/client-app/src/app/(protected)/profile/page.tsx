'use client';

import { ArchivePostDialog } from '@/components/posts/archive-post-dialog';
import { DeletePostDialog } from '@/components/posts/delete-post-dialog';
import { ManageablePostTile } from '@/components/posts/manageable-post-tile';
import { PostActivityNav } from '@/components/posts/post-activity-nav';
import { PostFormModal } from '@/components/posts/post-form-modal';
import { ProfileHeaderCard } from '@/components/profile/profile-header-card';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { APP_ROUTES } from '@/config/routes';
import { useAuth } from '@/context/auth-context';
import { useAccountStatsSync } from '@/hooks/use-account-stats-sync';
import { extractErrorMessage } from '@/lib/api/api-error';
import { postsApi } from '@/lib/api/posts.api';
import type { PostItem } from '@/types/post.types';
import { Archive, Grid, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

type ProfilePostsTab = 'active' | 'archived';

function sortPostsByUpdatedAt(posts: PostItem[]): PostItem[] {
  return [...posts].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}

export default function MyProfilePage() {
  const { account, logout } = useAuth();
  const syncAccountStats = useAccountStatsSync();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<ProfilePostsTab>('active');
  const [activePosts, setActivePosts] = useState<PostItem[]>([]);
  const [archivedPosts, setArchivedPosts] = useState<PostItem[]>([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<PostItem | null>(null);
  const [archivingPost, setArchivingPost] = useState<PostItem | null>(null);
  const [deletingPost, setDeletingPost] = useState<PostItem | null>(null);

  const loadMyPosts = useCallback(async () => {
    setIsLoadingPosts(true);
    setLoadError(null);

    try {
      const [published, archived] = await Promise.all([
        postsApi.getMyPosts(),
        postsApi.getMyArchivedPosts(),
      ]);
      setActivePosts(published);
      setArchivedPosts(archived);
    } catch (error) {
      setLoadError(extractErrorMessage(error, 'Failed to load your posts.'));
    } finally {
      setIsLoadingPosts(false);
    }
  }, []);

  const currentProfileId = account?.profile.id ?? null;

  useEffect(() => {
    if (!currentProfileId) {
      return;
    }
    void loadMyPosts();
  }, [currentProfileId, loadMyPosts]);

  if (!account) {
    return null;
  }

  const { user, profile, stats } = account;

  const handleSignOut = async () => {
    await logout();
    router.replace(APP_ROUTES.LOGIN);
  };

  const handlePostCreated = (createdPost: PostItem) => {
    setActivePosts((prev) => sortPostsByUpdatedAt([createdPost, ...prev]));
    setActiveTab('active');
    void syncAccountStats();
  };

  const handlePostEdited = (updatedPost: PostItem) => {
    setActivePosts((prev) =>
      sortPostsByUpdatedAt(prev.map((post) => (post.id === updatedPost.id ? updatedPost : post))),
    );
  };

  const handlePostArchiveToggled = (updatedPost: PostItem) => {
    if (updatedPost.isArchived) {
      setActivePosts((prev) => prev.filter((post) => post.id !== updatedPost.id));
      setArchivedPosts((prev) =>
        sortPostsByUpdatedAt([updatedPost, ...prev.filter((post) => post.id !== updatedPost.id)]),
      );
    } else {
      setArchivedPosts((prev) => prev.filter((post) => post.id !== updatedPost.id));
      setActivePosts((prev) =>
        sortPostsByUpdatedAt([updatedPost, ...prev.filter((post) => post.id !== updatedPost.id)]),
      );
    }
    void syncAccountStats();
  };

  const handlePostDeleted = (postId: string) => {
    setActivePosts((prev) => prev.filter((post) => post.id !== postId));
    setArchivedPosts((prev) => prev.filter((post) => post.id !== postId));
    void syncAccountStats();
  };

  const displayedPosts = activeTab === 'active' ? activePosts : archivedPosts;

  return (
    <div className="flex flex-col gap-6">
      <ProfileHeaderCard
        username={profile.username}
        displayName={profile.displayName}
        avatarUrl={profile.avatarUrl}
        bio={profile.bio}
        birthday={profile.birthday}
        email={user.email}
        isPublic={profile.isPublic}
        isOwnProfile
        stats={stats}
        onSignOut={handleSignOut}
      />

      <PostActivityNav />

      <section aria-label="Your posts" className="flex flex-col gap-4">
        <div className="flex flex-col items-stretch justify-between gap-3 border-b border-border pb-3 sm:flex-row sm:items-center">
          <div role="tablist" aria-label="Your post lists" className="flex items-center gap-2">
            <button
              id="tab-active-posts"
              type="button"
              role="tab"
              aria-selected={activeTab === 'active'}
              aria-controls="profile-posts-panel"
              onClick={() => setActiveTab('active')}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                activeTab === 'active'
                  ? 'bg-surface-elevated text-ink'
                  : 'text-ink-muted hover:bg-surface hover:text-ink'
              }`}
            >
              <Grid aria-hidden="true" className="h-4 w-4" />
              <span>Posts ({activePosts.length})</span>
            </button>

            <button
              id="tab-archived-posts"
              type="button"
              role="tab"
              aria-selected={activeTab === 'archived'}
              aria-controls="profile-posts-panel"
              onClick={() => setActiveTab('archived')}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                activeTab === 'archived'
                  ? 'bg-surface-elevated text-ink'
                  : 'text-ink-muted hover:bg-surface hover:text-ink'
              }`}
            >
              <Archive aria-hidden="true" className="h-4 w-4" />
              <span>Archived ({archivedPosts.length})</span>
            </button>
          </div>

          <Button
            type="button"
            variant="primary"
            size="sm"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setIsCreateModalOpen(true)}
          >
            New post
          </Button>
        </div>

        <div
          id="profile-posts-panel"
          role="tabpanel"
          aria-labelledby={activeTab === 'active' ? 'tab-active-posts' : 'tab-archived-posts'}
        >
          {loadError ? (
            <Alert variant="error" title="Could not load posts">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <span>{loadError}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void loadMyPosts()}
                >
                  Retry
                </Button>
              </div>
            </Alert>
          ) : isLoadingPosts ? (
            <div className="flex min-h-[200px] items-center justify-center rounded-2xl border border-border bg-surface">
              <Spinner size="md" label="Loading posts..." />
            </div>
          ) : displayedPosts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-12 text-center">
              <p className="text-base font-semibold text-ink">
                {activeTab === 'active' ? 'No posts yet' : 'No archived posts'}
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                {activeTab === 'active'
                  ? 'Share photos or videos with your followers to populate your profile.'
                  : 'Posts you archive are hidden from feeds and other users, and appear here.'}
              </p>
              {activeTab === 'active' ? (
                <div className="mt-5">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                    onClick={() => setIsCreateModalOpen(true)}
                  >
                    Create your first post
                  </Button>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {displayedPosts.map((post) => (
                <ManageablePostTile
                  key={post.id}
                  post={post}
                  onEdit={setEditingPost}
                  onToggleArchive={setArchivingPost}
                  onDelete={setDeletingPost}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <PostFormModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSaved={handlePostCreated}
      />

      <PostFormModal
        isOpen={Boolean(editingPost)}
        initialPost={editingPost}
        onClose={() => setEditingPost(null)}
        onSaved={handlePostEdited}
      />

      <ArchivePostDialog
        post={archivingPost}
        onClose={() => setArchivingPost(null)}
        onUpdated={handlePostArchiveToggled}
      />

      <DeletePostDialog
        post={deletingPost}
        onClose={() => setDeletingPost(null)}
        onDeleted={handlePostDeleted}
      />
    </div>
  );
}
