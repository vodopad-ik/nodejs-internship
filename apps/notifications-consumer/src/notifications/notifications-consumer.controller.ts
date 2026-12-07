import { Controller, Logger } from '@nestjs/common';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import { NOTIFICATIONS_DISPATCH_PATTERN } from './constants/notifications.constants';
import { NotificationEventPayload } from './interfaces/notification-event.interface';
import { NotificationsConsumerService } from './notifications-consumer.service';

interface RmqChannelLike {
  ack(message: unknown): void;
  nack(message: unknown, allUpTo?: boolean, requeue?: boolean): void;
}

@Controller()
export class NotificationsConsumerController {
  private readonly logger = new Logger(NotificationsConsumerController.name);

  constructor(private readonly notificationsConsumerService: NotificationsConsumerService) {}

  @EventPattern(NOTIFICATIONS_DISPATCH_PATTERN)
  async handleNotificationDispatch(
    @Payload() payload: NotificationEventPayload,
    @Ctx() context: RmqContext,
  ): Promise<void> {
    const channel = context.getChannelRef() as RmqChannelLike;
    const originalMessage: unknown = context.getMessage();

    try {
      await this.notificationsConsumerService.handleDispatch(payload);
      channel.ack(originalMessage);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Failed to process notification event (${payload?.type ?? 'unknown'}): ${errorMessage}`,
      );
      channel.nack(originalMessage, false, false);
    }
  }
}
