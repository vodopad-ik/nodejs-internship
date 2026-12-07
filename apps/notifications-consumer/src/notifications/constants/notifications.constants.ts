import { NotificationType } from '@prisma/client';

export type NotificationChannel = 'email' | 'in_app';

export const NOTIFICATIONS_DISPATCH_PATTERN = 'notifications.dispatch';
export const NOTIFICATIONS_PREFETCH_COUNT = 10;
export const NOTIFICATIONS_QUEUE_DEFAULT = 'innogram_notifications_queue';
export const NOTIFICATIONS_RMQ_URL_DEFAULT = 'amqp://guest:guest@localhost:5672';

export const getNotificationConfigKey = (
  type: NotificationType,
  channel: NotificationChannel,
): string => `notification.${type.toLowerCase()}.${channel}`;
