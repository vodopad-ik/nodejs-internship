import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '../common/constants/messages.constants';
import { createPaginatedResponse, getPaginationOffsets } from '../common/utils/pagination.util';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { NotificationsQueryDto } from './dto/notifications-query.dto';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
  ) {}

  private async getOwnedNotification(notificationId: string, currentProfileId: string) {
    const notification = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    });

    if (!notification) {
      throw new NotFoundException(ERROR_MESSAGES.NOTIFICATION_NOT_FOUND);
    }

    if (notification.profileId !== currentProfileId) {
      throw new ForbiddenException(ERROR_MESSAGES.NOT_ALLOWED_TO_ACCESS_NOTIFICATION);
    }

    return notification;
  }

  private async findByReadState(userId: string, isRead: boolean, query: NotificationsQueryDto) {
    const currentProfile = await this.usersService.getProfileByUserId(userId);
    const { skip, take } = getPaginationOffsets(query);

    const where: Prisma.NotificationWhereInput = {
      profileId: currentProfile.id,
      isRead,
      ...(query.type !== undefined && { type: query.type }),
    };

    const orderBy: Prisma.NotificationOrderByWithRelationInput[] = isRead
      ? [{ readAt: 'desc' }, { createdAt: 'desc' }]
      : [{ createdAt: 'desc' }];

    const [total, items] = await Promise.all([
      this.prisma.notification.count({ where }),
      this.prisma.notification.findMany({
        where,
        skip,
        take,
        orderBy,
      }),
    ]);

    return createPaginatedResponse(items, total, query);
  }

  async findUnwatched(userId: string, query: NotificationsQueryDto) {
    return this.findByReadState(userId, false, query);
  }

  async findWatched(userId: string, query: NotificationsQueryDto) {
    return this.findByReadState(userId, true, query);
  }

  async getUnreadCount(userId: string): Promise<{ unreadCount: number }> {
    const currentProfile = await this.usersService.getProfileByUserId(userId);
    const unreadCount = await this.prisma.notification.count({
      where: {
        profileId: currentProfile.id,
        isRead: false,
      },
    });

    return { unreadCount };
  }

  async markAsWatched(userId: string, notificationId: string) {
    const currentProfile = await this.usersService.getProfileByUserId(userId);
    const notification = await this.getOwnedNotification(notificationId, currentProfile.id);

    if (notification.isRead) {
      return notification;
    }

    return this.prisma.notification.update({
      where: { id: notificationId },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
  }

  async markAllAsWatched(userId: string): Promise<{ message: string; updatedCount: number }> {
    const currentProfile = await this.usersService.getProfileByUserId(userId);
    const result = await this.prisma.notification.updateMany({
      where: {
        profileId: currentProfile.id,
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    return {
      message: SUCCESS_MESSAGES.ALL_NOTIFICATIONS_MARKED_WATCHED,
      updatedCount: result.count,
    };
  }

  async remove(userId: string, notificationId: string): Promise<{ message: string }> {
    const currentProfile = await this.usersService.getProfileByUserId(userId);
    await this.getOwnedNotification(notificationId, currentProfile.id);

    await this.prisma.notification.delete({
      where: { id: notificationId },
    });

    return { message: SUCCESS_MESSAGES.NOTIFICATION_DELETED };
  }
}
