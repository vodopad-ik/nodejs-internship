import { NotificationType } from '@prisma/client';

export interface NotificationEventPayload {
  type: NotificationType;
  receiverProfileId: string;
  actorProfileId?: string;
  actorUsername?: string;
  actorDisplayName?: string | null;
  entityId?: string;
  secondaryEntityId?: string;
  preview?: string;
  metadata?: Record<string, string | number | boolean | null>;
}
