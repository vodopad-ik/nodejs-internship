import { Profile, Role, User } from '@prisma/client';
import { calculateProfileRecoveryDeadline } from '../constants/profiles.constants';

export type FollowRelationshipStatus = 'NONE' | 'PENDING' | 'ACCEPTED';

export interface ProfileStatsPayload {
  postsCount: number;
  followersCount: number;
  followingCount: number;
}

export interface MyProfileResponse {
  user: {
    id: string;
    email: string;
    role: Role;
    disabled: boolean;
    createdAt: Date;
  };
  profile: {
    id: string;
    userId: string;
    username: string;
    displayName: string | null;
    birthday: string | null;
    bio: string | null;
    avatarUrl: string | null;
    isPublic: boolean;
    deletedAt: Date | null;
    recoveryDeadline: Date | null;
    createdAt: Date;
    updatedAt: Date;
  };
  stats: ProfileStatsPayload;
}

export interface PublicProfileResponse {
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
  stats: ProfileStatsPayload;
  createdAt: Date;
}

function formatDateOnly(date: Date | null): string | null {
  if (!date) {
    return null;
  }
  return date.toISOString().split('T')[0] ?? null;
}

export function mapToMyProfileResponse(
  user: User,
  profile: Profile,
  stats: ProfileStatsPayload,
): MyProfileResponse {
  return {
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      disabled: user.disabled,
      createdAt: user.createdAt,
    },
    profile: {
      id: profile.id,
      userId: profile.userId,
      username: profile.username,
      displayName: profile.displayName,
      birthday: formatDateOnly(profile.birthday),
      bio: profile.bio,
      avatarUrl: profile.avatarUrl,
      isPublic: profile.isPublic,
      deletedAt: profile.deletedAt,
      recoveryDeadline: profile.deletedAt
        ? calculateProfileRecoveryDeadline(profile.deletedAt)
        : null,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    },
    stats,
  };
}

export function mapToPublicProfileResponse(params: {
  profile: Profile;
  stats: ProfileStatsPayload;
  isOwnProfile: boolean;
  followStatus: FollowRelationshipStatus;
  isFollowedByTarget: boolean;
}): PublicProfileResponse {
  const { profile, stats, isOwnProfile, followStatus, isFollowedByTarget } = params;
  const canViewContent = isOwnProfile || profile.isPublic || followStatus === 'ACCEPTED';

  return {
    id: profile.id,
    userId: profile.userId,
    username: profile.username,
    displayName: profile.displayName,
    birthday: canViewContent ? formatDateOnly(profile.birthday) : null,
    bio: profile.bio,
    avatarUrl: profile.avatarUrl,
    isPublic: profile.isPublic,
    isOwnProfile,
    canViewContent,
    followStatus,
    isFollowedByTarget,
    stats,
    createdAt: profile.createdAt,
  };
}
