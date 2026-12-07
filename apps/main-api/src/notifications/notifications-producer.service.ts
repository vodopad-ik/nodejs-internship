import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import {
  NOTIFICATIONS_DISPATCH_PATTERN,
  NOTIFICATIONS_RMQ_CLIENT,
} from './constants/notifications.constants';
import { NotificationEventPayload } from './interfaces/notification-event.interface';

@Injectable()
export class NotificationsProducerService implements OnModuleDestroy {
  private readonly logger = new Logger(NotificationsProducerService.name);

  constructor(@Inject(NOTIFICATIONS_RMQ_CLIENT) private readonly client: ClientProxy) {}

  async onModuleDestroy(): Promise<void> {
    await this.client.close();
  }

  publish(payload: NotificationEventPayload): void {
    if (!payload.receiverProfileId) {
      return;
    }

    if (payload.actorProfileId && payload.actorProfileId === payload.receiverProfileId) {
      return;
    }

    this.client.emit(NOTIFICATIONS_DISPATCH_PATTERN, payload).subscribe({
      error: (error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        this.logger.error(`Failed to publish notification event (${payload.type}): ${message}`);
      },
    });
  }

  publishMany(payloads: NotificationEventPayload[]): void {
    for (const payload of payloads) {
      this.publish(payload);
    }
  }
}
