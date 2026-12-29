export interface CommentProfileSummary {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
}

export interface CommentItem {
  id: string;
  postId: string;
  profileId: string;
  parentCommentId: string | null;
  content: string;
  createdAt: string;
  updatedAt: string;
  profile: CommentProfileSummary;
  likesCount: number;
  repliesCount: number;
  isLiked: boolean;
  mentions: CommentProfileSummary[];
}

export interface CreateCommentPayload {
  content: string;
  parentCommentId?: string;
}
