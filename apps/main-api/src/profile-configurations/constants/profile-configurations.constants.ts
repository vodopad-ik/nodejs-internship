import { NotificationType } from '@prisma/client';

export type NotificationChannel = 'email' | 'in_app';

export interface NotificationConfigurationCatalogItem {
  channel: NotificationChannel;
  description: string;
  key: string;
  notificationType: NotificationType;
}

export const PROFILE_CONFIGURATION_KEY_REGEX = /^[a-z0-9]+([._-][a-z0-9]+)*$/;

export const getNotificationConfigKey = (
  type: NotificationType,
  channel: NotificationChannel,
): string => `notification.${type.toLowerCase()}.${channel}`;

const NOTIFICATION_TYPE_LABELS: ReadonlyArray<{
  label: string;
  type: NotificationType;
}> = [
  { type: NotificationType.NEW_FOLLOWER, label: 'new follower' },
  { type: NotificationType.FOLLOW_REQUEST, label: 'follow request' },
  { type: NotificationType.POST_LIKE, label: 'post like' },
  { type: NotificationType.COMMENT_LIKE, label: 'comment like' },
  { type: NotificationType.NEW_COMMENT, label: 'new comment on post' },
  { type: NotificationType.CHAT_MESSAGE, label: 'new chat message' },
  { type: NotificationType.GROUP_CHAT_CREATED, label: 'added to group chat' },
  { type: NotificationType.NEW_POST, label: 'new post from followed user' },
  { type: NotificationType.MENTION, label: 'mention in post or comment' },
];

export const NOTIFICATION_CONFIGURATION_CATALOG: readonly NotificationConfigurationCatalogItem[] =
  NOTIFICATION_TYPE_LABELS.flatMap(({ type, label }) => [
    {
      key: getNotificationConfigKey(type, 'in_app'),
      notificationType: type,
      channel: 'in_app' as const,
      description: `In-app notifications for ${label}`,
    },
    {
      key: getNotificationConfigKey(type, 'email'),
      notificationType: type,
      channel: 'email' as const,
      description: `Email notifications for ${label}`,
    },
  ]);
