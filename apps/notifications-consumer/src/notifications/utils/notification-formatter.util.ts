import { NotificationType, Prisma } from '@prisma/client';
import {
  FormattedNotification,
  NotificationEventPayload,
} from '../interfaces/notification-event.interface';

function resolveActorLabel(payload: NotificationEventPayload): string {
  if (payload.actorUsername) {
    return `@${payload.actorUsername}`;
  }
  if (payload.actorDisplayName) {
    return payload.actorDisplayName;
  }
  return 'Someone';
}

function buildNotificationData(
  payload: NotificationEventPayload,
  actionPath: string,
): Prisma.InputJsonObject {
  return {
    actionPath,
    ...(payload.actorProfileId !== undefined && { actorProfileId: payload.actorProfileId }),
    ...(payload.actorUsername !== undefined && { actorUsername: payload.actorUsername }),
    ...(payload.actorDisplayName !== undefined && { actorDisplayName: payload.actorDisplayName }),
    ...(payload.entityId !== undefined && { entityId: payload.entityId }),
    ...(payload.secondaryEntityId !== undefined && {
      secondaryEntityId: payload.secondaryEntityId,
    }),
    ...(payload.preview !== undefined && { preview: payload.preview }),
    ...(payload.metadata !== undefined && { metadata: payload.metadata }),
  };
}

export function formatNotificationEvent(payload: NotificationEventPayload): FormattedNotification {
  const actor = resolveActorLabel(payload);

  switch (payload.type) {
    case NotificationType.NEW_FOLLOWER: {
      const actionPath = payload.actorUsername ? `/profile/${payload.actorUsername}` : '/follows';
      return {
        title: 'New follower',
        message: `${actor} started following you.`,
        actionLabel: 'View profile',
        actionPath,
        data: buildNotificationData(payload, actionPath),
      };
    }

    case NotificationType.FOLLOW_REQUEST: {
      const actionPath = '/follows/requests';
      return {
        title: 'New follow request',
        message: `${actor} requested to follow you.`,
        actionLabel: 'Review request',
        actionPath,
        data: buildNotificationData(payload, actionPath),
      };
    }

    case NotificationType.POST_LIKE: {
      const actionPath = payload.entityId ? `/posts/${payload.entityId}` : '/notifications';
      return {
        title: 'New like on your post',
        message: `${actor} liked your post.`,
        actionLabel: 'View post',
        actionPath,
        data: buildNotificationData(payload, actionPath),
      };
    }

    case NotificationType.COMMENT_LIKE: {
      const actionPath = payload.entityId ? `/posts/${payload.entityId}` : '/notifications';
      return {
        title: 'New like on your comment',
        message: `${actor} liked your comment.`,
        actionLabel: 'View comment',
        actionPath,
        data: buildNotificationData(payload, actionPath),
      };
    }

    case NotificationType.NEW_COMMENT: {
      const actionPath = payload.entityId ? `/posts/${payload.entityId}` : '/notifications';
      return {
        title: 'New comment on your post',
        message: `${actor} commented on your post.`,
        actionLabel: 'View comment',
        actionPath,
        data: buildNotificationData(payload, actionPath),
      };
    }

    case NotificationType.CHAT_MESSAGE: {
      const actionPath = payload.entityId ? `/chats/${payload.entityId}` : '/chats';
      return {
        title: 'New message',
        message: `${actor} sent you a message.`,
        actionLabel: 'Open chat',
        actionPath,
        data: buildNotificationData(payload, actionPath),
      };
    }

    case NotificationType.GROUP_CHAT_CREATED: {
      const actionPath = payload.entityId ? `/chats/${payload.entityId}` : '/chats';
      const groupTitle = payload.preview ? ` "${payload.preview}"` : '';
      return {
        title: 'Added to a group chat',
        message: `${actor} added you to group chat${groupTitle}.`,
        actionLabel: 'Open group chat',
        actionPath,
        data: buildNotificationData(payload, actionPath),
      };
    }

    case NotificationType.NEW_POST: {
      const actionPath = payload.entityId ? `/posts/${payload.entityId}` : '/notifications';
      return {
        title: 'New post',
        message: `${actor} shared a new post.`,
        actionLabel: 'View post',
        actionPath,
        data: buildNotificationData(payload, actionPath),
      };
    }

    case NotificationType.MENTION: {
      const actionPath = payload.entityId ? `/posts/${payload.entityId}` : '/notifications';
      const source = payload.metadata?.source === 'comment' ? 'a comment' : 'a post';
      return {
        title: 'You were mentioned',
        message: `${actor} mentioned you in ${source}.`,
        actionLabel: 'View mention',
        actionPath,
        data: buildNotificationData(payload, actionPath),
      };
    }

    case NotificationType.CUSTOM:
    case NotificationType.SYSTEM:
    default: {
      const actionPath = '/notifications';
      return {
        title: 'System notification',
        message: payload.preview ?? 'You have a new notification on Innogram.',
        actionLabel: 'Open Innogram',
        actionPath,
        data: buildNotificationData(payload, actionPath),
      };
    }
  }
}
