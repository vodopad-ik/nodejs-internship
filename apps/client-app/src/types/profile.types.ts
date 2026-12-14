export type UserRole = 'USER' | 'ADMIN';
export type FollowRelationshipStatus = 'NONE' | 'PENDING' | 'ACCEPTED';

export interface ProfileStats {
  postsCount: number;
  followersCount: number;
  followingCount: number;
}

export interface UserAccountInfo {
  id: string;
  email: string;
  role: UserRole;
  disabled: boolean;
  createdAt: string;
}

export interface OwnProfileDetails {
  id: string;
  userId: string;
  username: string;
  displayName: string | null;
  birthday: string | null;
  bio: string | null;
  avatarUrl: string | null;
  isPublic: boolean;
  deletedAt: string | null;
  recoveryDeadline: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MyProfileData {
  user: UserAccountInfo;
  profile: OwnProfileDetails;
  stats: ProfileStats;
}

export interface PublicProfileData {
  id: string;
  userId: string;
  username: string;
  displayName: string | null;
  birthday: string | null;
  bio: string | null;
  avatarUrl: string | null;
  isPublic: boolean;
  isOwnProfile: boolean;
  canViewContent: boolean;
  followStatus: FollowRelationshipStatus;
  isFollowedByTarget: boolean;
  stats: ProfileStats;
  createdAt: string;
}

export interface UpdateMyProfilePayload {
  displayName?: string;
  bio?: string | null;
  birthday?: string | null;
  isPublic?: boolean;
  avatarUrl?: string | null;
}

export interface SoftDeleteProfileResponse {
  message: string;
  deletedAt: string;
  recoveryDeadline: string;
}
