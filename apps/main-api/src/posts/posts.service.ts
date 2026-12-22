import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NotificationType, Prisma } from '@prisma/client';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '../common/constants/messages.constants';
import {
  DEFAULT_SORT_ORDER,
  PaginationQueryDto,
  SortOrder,
} from '../common/dto/pagination-query.dto';
import { extractMentionUsernames } from '../common/utils/mention.util';
import { createPaginatedResponse, getPaginationOffsets } from '../common/utils/pagination.util';
import { NOTIFICATION_PREVIEW_MAX_LENGTH } from '../notifications/constants/notifications.constants';
import { NotificationsProducerService } from '../notifications/notifications-producer.service';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { CreatePostDto } from './dto/create-post.dto';
import {
  DEFAULT_POST_SORT_BY,
  PostFilterQueryDto,
  PostMediaFilter,
  PostSortBy,
} from './dto/post-filter-query.dto';
import { SearchPostDto } from './dto/search-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { toPostResponse } from './mappers/post.mapper';

const MEDIA_MIME_PREFIX_BY_FILTER: Record<Exclude<PostMediaFilter, 'all'>, string> = {
  image: 'image/',
  video: 'video/',
};

@Injectable()
export class PostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly notificationsProducer: NotificationsProducerService,
  ) {}

  private async dispatchPostCreatedNotifications(
    authorProfile: { id: string; username: string; displayName: string | null },
    post: { id: string; content: string | null },
  ): Promise<void> {
    const mentionedUsernames = extractMentionUsernames(post.content ?? '');

    const [followers, mentionedProfiles] = await Promise.all([
      this.prisma.profileFollow.findMany({
        where: { profileId: authorProfile.id, accepted: true },
        select: { followerId: true },
      }),
      mentionedUsernames.length > 0
        ? this.prisma.profile.findMany({
            where: { username: { in: mentionedUsernames, mode: 'insensitive' } },
            select: { id: true },
          })
        : Promise.resolve([]),
    ]);

    const preview = post.content
      ? post.content.slice(0, NOTIFICATION_PREVIEW_MAX_LENGTH)
      : undefined;

    this.notificationsProducer.publishMany(
      followers.map((follower) => ({
        type: NotificationType.NEW_POST,
        receiverProfileId: follower.followerId,
        actorProfileId: authorProfile.id,
        actorUsername: authorProfile.username,
        actorDisplayName: authorProfile.displayName,
        entityId: post.id,
        preview,
      })),
    );

    this.notificationsProducer.publishMany(
      mentionedProfiles.map((mentioned) => ({
        type: NotificationType.MENTION,
        receiverProfileId: mentioned.id,
        actorProfileId: authorProfile.id,
        actorUsername: authorProfile.username,
        actorDisplayName: authorProfile.displayName,
        entityId: post.id,
        preview,
        metadata: { source: 'post' },
      })),
    );
  }

  private async getPostAndCheckOwnership(postId: string, userId: string) {
    const profile = await this.usersService.getProfileByUserId(userId);
    const post = await this.prisma.post.findUnique({ where: { id: postId } });
    if (!post) {
      throw new NotFoundException(ERROR_MESSAGES.POST_NOT_FOUND);
    }
    if (post.profileId !== profile.id) {
      throw new ForbiddenException(ERROR_MESSAGES.NOT_ALLOWED_TO_MODIFY_POST);
    }

    return { post, profile };
  }

  private async getAcceptedFollowingIds(followerId: string): Promise<string[]> {
    const follows = await this.prisma.profileFollow.findMany({
      where: { followerId, accepted: true },
      select: { profileId: true },
    });

    return follows.map((follow) => follow.profileId);
  }

  private async getVisiblePostsWhere(currentProfileId: string): Promise<Prisma.PostWhereInput> {
    const authorIds = await this.getAcceptedFollowingIds(currentProfileId);

    return {
      isArchived: false,
      OR: [
        { profile: { isPublic: true } },
        { profileId: { in: authorIds } },
        { profileId: currentProfileId },
      ],
    };
  }

  private getMediaTypeWhere(mediaType?: PostMediaFilter): Prisma.PostWhereInput {
    if (!mediaType || mediaType === 'all') {
      return {};
    }

    const mimePrefix = MEDIA_MIME_PREFIX_BY_FILTER[mediaType];
    return {
      postAssets: {
        some: {
          asset: { fileType: { startsWith: mimePrefix } },
        },
      },
    };
  }

  private getPostOrderBy(
    sortBy: PostSortBy = DEFAULT_POST_SORT_BY,
    sortOrder: SortOrder = DEFAULT_SORT_ORDER,
  ): Prisma.PostOrderByWithRelationInput[] {
    switch (sortBy) {
      case 'createdAt':
        return [{ createdAt: sortOrder }, { id: 'desc' }];
      case 'likesCount':
        return [{ likes: { _count: sortOrder } }, { updatedAt: 'desc' }, { id: 'desc' }];
      case 'commentsCount':
        return [{ comments: { _count: sortOrder } }, { updatedAt: 'desc' }, { id: 'desc' }];
      case 'updatedAt':
      default:
        return [{ updatedAt: sortOrder }, { id: 'desc' }];
    }
  }

  private getPostInclude(currentProfileId: string) {
    return {
      profile: {
        select: {
          id: true,
          username: true,
          displayName: true,
          avatarUrl: true,
          isPublic: true,
        },
      },
      postAssets: {
        include: { asset: true },
        orderBy: { orderIndex: 'asc' as const },
      },
      _count: {
        select: {
          likes: true,
          comments: true,
        },
      },
      likes: {
        where: { profileId: currentProfileId },
        select: { profileId: true },
      },
    };
  }

  async getAccessiblePost(postId: string, currentProfileId: string) {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      include: this.getPostInclude(currentProfileId),
    });

    if (!post) {
      throw new NotFoundException(ERROR_MESSAGES.POST_NOT_FOUND);
    }

    const isOwner = currentProfileId === post.profileId;

    if (post.isArchived && !isOwner) {
      throw new NotFoundException(ERROR_MESSAGES.POST_NOT_FOUND);
    }

    if (!post.profile.isPublic && !isOwner) {
      const isFollower = await this.prisma.profileFollow.findUnique({
        where: {
          profileId_followerId: {
            profileId: post.profileId,
            followerId: currentProfileId,
          },
        },
      });
      if (!isFollower?.accepted) {
        throw new ForbiddenException(ERROR_MESSAGES.PROFILE_IS_PRIVATE);
      }
    }

    return post;
  }

  async create(userId: string, dto: CreatePostDto) {
    const profile = await this.usersService.getProfileByUserId(userId);
    const assets = await this.prisma.asset.findMany({ where: { id: { in: dto.assetIds } } });
    if (assets.length !== dto.assetIds.length) {
      throw new BadRequestException(ERROR_MESSAGES.ASSETS_DO_NOT_EXIST);
    }

    const post = await this.prisma.post.create({
      data: {
        content: dto.content,
        profileId: profile.id,
        postAssets: {
          create: dto.assetIds.map((assetId, orderIndex) => ({
            assetId,
            orderIndex,
          })),
        },
      },
      include: this.getPostInclude(profile.id),
    });

    await this.dispatchPostCreatedNotifications(profile, post);

    return toPostResponse(post);
  }

  async findOne(id: string, userId: string) {
    const currentProfile = await this.usersService.getProfileByUserId(userId);
    const post = await this.getAccessiblePost(id, currentProfile.id);
    return toPostResponse(post);
  }

  async update(id: string, userId: string, dto: UpdatePostDto) {
    const { post, profile } = await this.getPostAndCheckOwnership(id, userId);
    if (post.isArchived) {
      throw new BadRequestException(ERROR_MESSAGES.ARCHIVED_POST_CANNOT_BE_MODIFIED);
    }

    return this.prisma.$transaction(async (tx) => {
      if (dto.assetIds) {
        const assets = await tx.asset.findMany({
          where: {
            id: { in: dto.assetIds },
          },
        });

        if (assets.length !== dto.assetIds.length) {
          throw new BadRequestException(ERROR_MESSAGES.ASSETS_DO_NOT_EXIST);
        }
        await tx.postAsset.deleteMany({ where: { postId: id } });
        await tx.postAsset.createMany({
          data: dto.assetIds.map((assetId, orderIndex) => ({
            postId: id,
            assetId,
            orderIndex,
          })),
        });
      }

      const updatedPost = await tx.post.update({
        where: { id },
        data: {
          content: dto.content,
          // Explicit timestamp ensures asset-only edits (dto.content === undefined) also refresh updatedAt
          updatedAt: new Date(),
        },
        include: this.getPostInclude(profile.id),
      });

      return toPostResponse(updatedPost);
    });
  }

  async remove(id: string, userId: string) {
    await this.getPostAndCheckOwnership(id, userId);

    await this.prisma.post.delete({ where: { id } });
  }

  async archivePost(id: string, userId: string) {
    const { post, profile } = await this.getPostAndCheckOwnership(id, userId);

    const archivedPost = await this.prisma.post.update({
      where: { id },
      data: {
        isArchived: true,
        // Preserve content modification timestamp so visibility toggles do not reorder posts
        updatedAt: post.updatedAt,
      },
      include: this.getPostInclude(profile.id),
    });

    return toPostResponse(archivedPost);
  }

  async unarchivePost(id: string, userId: string) {
    const { post, profile } = await this.getPostAndCheckOwnership(id, userId);

    const restoredPost = await this.prisma.post.update({
      where: { id },
      data: {
        isArchived: false,
        // Preserve original content modification timestamp so unarchiving does not bump post to top of feed
        updatedAt: post.updatedAt,
      },
      include: this.getPostInclude(profile.id),
    });

    return toPostResponse(restoredPost);
  }

  async findMyPosts(userId: string) {
    const profile = await this.usersService.getProfileByUserId(userId);

    const posts = await this.prisma.post.findMany({
      where: { profileId: profile.id, isArchived: false },
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      include: this.getPostInclude(profile.id),
    });

    return posts.map((post) => toPostResponse(post));
  }

  async findMyArchivedPosts(userId: string) {
    const profile = await this.usersService.getProfileByUserId(userId);

    const posts = await this.prisma.post.findMany({
      where: { profileId: profile.id, isArchived: true },
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      include: this.getPostInclude(profile.id),
    });

    return posts.map((post) => toPostResponse(post));
  }

  async getFeed(userId: string, query: PostFilterQueryDto) {
    const profile = await this.usersService.getProfileByUserId(userId);
    const authorIds = await this.getAcceptedFollowingIds(profile.id);

    if (authorIds.length === 0) {
      return createPaginatedResponse([], 0, query);
    }

    const { skip, take } = getPaginationOffsets(query);

    const where: Prisma.PostWhereInput = {
      profileId: {
        in: authorIds,
      },
      isArchived: false,
      ...this.getMediaTypeWhere(query.mediaType),
    };

    const [total, items] = await Promise.all([
      this.prisma.post.count({ where }),
      this.prisma.post.findMany({
        where,
        skip,
        take,
        orderBy: this.getPostOrderBy(query.sortBy, query.sortOrder),
        include: this.getPostInclude(profile.id),
      }),
    ]);

    const responseItems = items.map((item) => toPostResponse(item));
    return createPaginatedResponse(responseItems, total, query);
  }

  async search(userId: string, searchDto: SearchPostDto) {
    const profile = await this.usersService.getProfileByUserId(userId);
    const visiblePostsWhere = await this.getVisiblePostsWhere(profile.id);

    const where: Prisma.PostWhereInput = {
      ...visiblePostsWhere,
      ...this.getMediaTypeWhere(searchDto.mediaType),
      content: {
        contains: searchDto.query,
        mode: 'insensitive',
      },
    };

    const { skip, take } = getPaginationOffsets(searchDto);

    const [total, items] = await Promise.all([
      this.prisma.post.count({ where }),
      this.prisma.post.findMany({
        where,
        skip,
        take,
        orderBy: this.getPostOrderBy(searchDto.sortBy, searchDto.sortOrder),
        include: this.getPostInclude(profile.id),
      }),
    ]);

    const responseItems = items.map((item) => toPostResponse(item));
    return createPaginatedResponse(responseItems, total, searchDto);
  }

  async likePost(postId: string, userId: string) {
    const currentProfile = await this.usersService.getProfileByUserId(userId);
    const post = await this.getAccessiblePost(postId, currentProfile.id);

    if (post.isArchived) {
      throw new BadRequestException(ERROR_MESSAGES.ARCHIVED_POST_CANNOT_BE_MODIFIED);
    }

    const existingLike = await this.prisma.postLike.findUnique({
      where: { postId_profileId: { postId, profileId: currentProfile.id } },
    });
    if (existingLike) {
      throw new ConflictException(ERROR_MESSAGES.POST_ALREADY_LIKED);
    }

    await this.prisma.postLike.create({ data: { postId, profileId: currentProfile.id } });

    this.notificationsProducer.publish({
      type: NotificationType.POST_LIKE,
      receiverProfileId: post.profileId,
      actorProfileId: currentProfile.id,
      actorUsername: currentProfile.username,
      actorDisplayName: currentProfile.displayName,
      entityId: postId,
      preview: post.content ? post.content.slice(0, NOTIFICATION_PREVIEW_MAX_LENGTH) : undefined,
    });

    return { message: SUCCESS_MESSAGES.POST_LIKED };
  }

  async unlikePost(postId: string, userId: string) {
    const currentProfile = await this.usersService.getProfileByUserId(userId);

    try {
      await this.prisma.postLike.delete({
        where: { postId_profileId: { postId, profileId: currentProfile.id } },
      });
      return { message: SUCCESS_MESSAGES.POST_UNLIKED };
    } catch (error: unknown) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException(ERROR_MESSAGES.POST_LIKE_NOT_FOUND);
      }
      throw error;
    }
  }

  async getPostLikes(postId: string, userId: string, query: PaginationQueryDto) {
    const currentProfile = await this.usersService.getProfileByUserId(userId);
    await this.getAccessiblePost(postId, currentProfile.id);

    const { skip, take } = getPaginationOffsets(query);
    const where = { postId };

    const [total, items] = await Promise.all([
      this.prisma.postLike.count({ where }),
      this.prisma.postLike.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          profile: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        },
      }),
    ]);

    return createPaginatedResponse(items, total, query);
  }

  async findMyLikedPosts(userId: string, query: PostFilterQueryDto) {
    const currentProfile = await this.usersService.getProfileByUserId(userId);
    const visiblePostsWhere = await this.getVisiblePostsWhere(currentProfile.id);
    const mediaTypeWhere = this.getMediaTypeWhere(query.mediaType);
    const { skip, take } = getPaginationOffsets(query);

    // Default to ordering by when the user liked each post unless an explicit post sortBy field is requested
    if (!query.sortBy) {
      const likeWhere: Prisma.PostLikeWhereInput = {
        profileId: currentProfile.id,
        posts: {
          ...visiblePostsWhere,
          ...mediaTypeWhere,
        },
      };

      const [total, items] = await Promise.all([
        this.prisma.postLike.count({ where: likeWhere }),
        this.prisma.postLike.findMany({
          where: likeWhere,
          skip,
          take,
          orderBy: [{ createdAt: query.sortOrder ?? DEFAULT_SORT_ORDER }, { postId: 'desc' }],
          include: { posts: { include: this.getPostInclude(currentProfile.id) } },
        }),
      ]);

      const posts = items.map((like) => toPostResponse(like.posts));
      return createPaginatedResponse(posts, total, query);
    }

    const where: Prisma.PostWhereInput = {
      ...visiblePostsWhere,
      ...mediaTypeWhere,
      likes: { some: { profileId: currentProfile.id } },
    };

    const [total, items] = await Promise.all([
      this.prisma.post.count({ where }),
      this.prisma.post.findMany({
        where,
        skip,
        take,
        orderBy: this.getPostOrderBy(query.sortBy, query.sortOrder),
        include: this.getPostInclude(currentProfile.id),
      }),
    ]);

    const posts = items.map((post) => toPostResponse(post));
    return createPaginatedResponse(posts, total, query);
  }

  async findMyCommentedPosts(userId: string, query: PostFilterQueryDto) {
    const currentProfile = await this.usersService.getProfileByUserId(userId);
    const visiblePostsWhere = await this.getVisiblePostsWhere(currentProfile.id);

    const { skip, take } = getPaginationOffsets(query);
    const where: Prisma.PostWhereInput = {
      ...visiblePostsWhere,
      ...this.getMediaTypeWhere(query.mediaType),
      comments: { some: { profileId: currentProfile.id } },
    };

    const [total, items] = await Promise.all([
      this.prisma.post.count({ where }),
      this.prisma.post.findMany({
        where,
        skip,
        take,
        orderBy: this.getPostOrderBy(query.sortBy, query.sortOrder),
        include: this.getPostInclude(currentProfile.id),
      }),
    ]);

    const posts = items.map((post) => toPostResponse(post));
    return createPaginatedResponse(posts, total, query);
  }
}
