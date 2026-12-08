import { Controller, Delete, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { AccessGuard } from '../auth/guards/access.guard';
import { CurrentUserId } from '../common/decorators/current-user-id.decorator';
import { NotificationsQueryDto } from './dto/notifications-query.dto';
import { NotificationsService } from './notifications.service';

@ApiTags('notifications')
@ApiBearerAuth()
@UseGuards(AccessGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'Get paginated list of unwatched notifications for current user' })
  @ApiOkResponse({ description: 'Paginated list of unwatched notifications' })
  async findUnwatched(@CurrentUserId() userId: string, @Query() query: NotificationsQueryDto) {
    return this.notificationsService.findUnwatched(userId, query);
  }

  @Get('watched')
  @ApiOperation({ summary: 'Get paginated list of watched notifications for current user' })
  @ApiOkResponse({ description: 'Paginated list of watched notifications' })
  async findWatched(@CurrentUserId() userId: string, @Query() query: NotificationsQueryDto) {
    return this.notificationsService.findWatched(userId, query);
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get total count of unwatched notifications for current user' })
  @ApiOkResponse({ description: 'Current unwatched notifications count' })
  async getUnreadCount(@CurrentUserId() userId: string) {
    return this.notificationsService.getUnreadCount(userId);
  }

  @Patch('watch-all')
  @ApiOperation({ summary: 'Mark all unwatched notifications as watched' })
  @ApiOkResponse({ description: 'All unwatched notifications marked as watched' })
  async markAllAsWatched(@CurrentUserId() userId: string) {
    return this.notificationsService.markAllAsWatched(userId);
  }

  @Patch(':notificationId/watch')
  @ApiOperation({ summary: 'Mark a single notification as watched' })
  @ApiParam({ name: 'notificationId', description: 'Notification ID' })
  @ApiOkResponse({ description: 'Notification marked as watched' })
  @ApiForbiddenResponse({ description: 'You are not allowed to access this notification' })
  @ApiNotFoundResponse({ description: 'Notification not found' })
  async markAsWatched(
    @CurrentUserId() userId: string,
    @Param('notificationId') notificationId: string,
  ) {
    return this.notificationsService.markAsWatched(userId, notificationId);
  }

  @Delete(':notificationId')
  @ApiOperation({ summary: 'Delete a single notification belonging to current user' })
  @ApiParam({ name: 'notificationId', description: 'Notification ID' })
  @ApiOkResponse({ description: 'Notification deleted successfully' })
  @ApiForbiddenResponse({ description: 'You are not allowed to access this notification' })
  @ApiNotFoundResponse({ description: 'Notification not found' })
  async remove(@CurrentUserId() userId: string, @Param('notificationId') notificationId: string) {
    return this.notificationsService.remove(userId, notificationId);
  }
}
