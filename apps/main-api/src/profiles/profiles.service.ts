import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '../common/constants/messages.constants';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import {
  calculateProfileRecoveryDeadline,
  isProfileRecoveryExpired,
} from './constants/profiles.constants';
import { UpdateMyProfileDto } from './dto/update-my-profile.dto';
import {
  FollowRelationshipStatus,
  mapToMyProfileResponse,
  mapToPublicProfileResponse,
  MyProfileResponse,
  ProfileStatsPayload,
  PublicProfileResponse,
} from './mappers/profile.mapper';

@Injectable()
export class ProfilesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
  ) {}

  private async getProfileStats(profileId: string): Promise<ProfileStatsPayload> {
    const [postsCount, followersCount, followingCount] = await Promise.all([
      this.prisma.post.count({
        where: { profileId, isArchived: false },
      }),
      this.prisma.profileFollow.count({
        where: { profileId, accepted: true },
      }),
      this.prisma.profileFollow.count({
        where: { followerId: profileId, accepted: true },
      }),
    ]);

    return {
      postsCount,
      followersCount,
      followingCount,
    };
  }

  async getMyProfile(currentUserId: string): Promise<MyProfileResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: currentUserId },
      include: { profile: true },
    });

    if (!user) {
      throw new NotFoundException(ERROR_MESSAGES.USER_NOT_FOUND);
    }

    if (!user.profile) {
      throw new NotFoundException(ERROR_MESSAGES.PROFILE_NOT_FOUND);
    }

    if (user.profile.deletedAt && isProfileRecoveryExpired(user.profile.deletedAt)) {
      throw new ForbiddenException(ERROR_MESSAGES.PROFILE_RECOVERY_EXPIRED);
    }

    const stats = await this.getProfileStats(user.profile.id);
    return mapToMyProfileResponse(user, user.profile, stats);
  }

  async getProfileByUsername(
    username: string,
    currentUserId: string,
  ): Promise<PublicProfileResponse> {
    const [currentProfile, targetProfile] = await Promise.all([
      this.usersService.getProfileByUserId(currentUserId),
      this.prisma.profile.findUnique({
        where: { username },
      }),
    ]);

    if (!targetProfile) {
      throw new NotFoundException(ERROR_MESSAGES.PROFILE_NOT_FOUND);
    }

    const isOwnProfile = currentProfile.id === targetProfile.id;
    if (targetProfile.deletedAt && !isOwnProfile) {
      throw new NotFoundException(ERROR_MESSAGES.PROFILE_NOT_FOUND);
    }

    let followStatus: FollowRelationshipStatus = 'NONE';
    let isFollowedByTarget = false;

    if (!isOwnProfile) {
      const [outgoingFollow, incomingFollow] = await Promise.all([
        this.prisma.profileFollow.findUnique({
          where: {
            profileId_followerId: {
              profileId: targetProfile.id,
              followerId: currentProfile.id,
            },
          },
        }),
        this.prisma.profileFollow.findUnique({
          where: {
            profileId_followerId: {
              profileId: currentProfile.id,
              followerId: targetProfile.id,
            },
          },
        }),
      ]);

      if (outgoingFollow) {
        followStatus = outgoingFollow.accepted ? 'ACCEPTED' : 'PENDING';
      }
      isFollowedByTarget = Boolean(incomingFollow?.accepted);
    }

    const stats = await this.getProfileStats(targetProfile.id);

    return mapToPublicProfileResponse({
      profile: targetProfile,
      stats,
      isOwnProfile,
      followStatus,
      isFollowedByTarget,
    });
  }

  async updateMyProfile(
    currentUserId: string,
    dto: UpdateMyProfileDto,
  ): Promise<MyProfileResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: currentUserId },
      include: { profile: true },
    });

    if (!user || !user.profile) {
      throw new NotFoundException(ERROR_MESSAGES.PROFILE_NOT_FOUND);
    }

    if (user.profile.deletedAt) {
      throw new ForbiddenException(ERROR_MESSAGES.PROFILE_ALREADY_DELETED);
    }

    const updateData: Prisma.ProfileUpdateInput = {
      ...(dto.displayName !== undefined && { displayName: dto.displayName }),
      ...(dto.bio !== undefined && { bio: dto.bio }),
      ...(dto.isPublic !== undefined && { isPublic: dto.isPublic }),
      ...(dto.avatarUrl !== undefined && { avatarUrl: dto.avatarUrl }),
      ...(dto.birthday !== undefined && {
        birthday: dto.birthday ? new Date(dto.birthday) : null,
      }),
    };

    if (Object.keys(updateData).length === 0) {
      throw new BadRequestException(ERROR_MESSAGES.NO_FIELDS_TO_UPDATE);
    }

    const updatedProfile = await this.prisma.profile.update({
      where: { id: user.profile.id },
      data: updateData,
    });

    const stats = await this.getProfileStats(updatedProfile.id);
    return mapToMyProfileResponse(user, updatedProfile, stats);
  }

  async softDeleteMyProfile(currentUserId: string) {
    const currentProfile = await this.usersService.getProfileByUserId(currentUserId);

    if (currentProfile.deletedAt) {
      throw new ConflictException(ERROR_MESSAGES.PROFILE_ALREADY_DELETED);
    }

    const deletedAt = new Date();
    await this.prisma.profile.update({
      where: { id: currentProfile.id },
      data: { deletedAt },
    });

    return {
      message: SUCCESS_MESSAGES.PROFILE_SOFT_DELETED,
      deletedAt,
      recoveryDeadline: calculateProfileRecoveryDeadline(deletedAt),
    };
  }

  async recoverMyProfile(currentUserId: string): Promise<MyProfileResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: currentUserId },
      include: { profile: true },
    });

    if (!user || !user.profile) {
      throw new NotFoundException(ERROR_MESSAGES.PROFILE_NOT_FOUND);
    }

    if (!user.profile.deletedAt) {
      throw new BadRequestException(ERROR_MESSAGES.PROFILE_NOT_DELETED);
    }

    if (isProfileRecoveryExpired(user.profile.deletedAt)) {
      throw new ForbiddenException(ERROR_MESSAGES.PROFILE_RECOVERY_EXPIRED);
    }

    const recoveredProfile = await this.prisma.profile.update({
      where: { id: user.profile.id },
      data: { deletedAt: null },
    });

    const stats = await this.getProfileStats(recoveredProfile.id);
    return mapToMyProfileResponse(user, recoveredProfile, stats);
  }
}
