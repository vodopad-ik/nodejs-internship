import { Injectable } from '@nestjs/common';
import { NotificationType } from '@prisma/client';
import { MailService } from '../mail/mail.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeEmitterService } from '../realtime/realtime-emitter.service';
import { getNotificationConfigKey } from './constants/notifications.constants';
import { NotificationEventPayload } from './interfaces/notification-event.interface';
import { formatNotificationEvent } from './utils/notification-formatter.util';

interface ChannelDecision {
  emailAllowed: boolean;
  inAppAllowed: boolean;
}

@Injectable()
export class NotificationsConsumerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly realtimeEmitter: RealtimeEmitterService,
  ) {}

  private async evaluateChannels(
    receiverProfileId: string,
    type: NotificationType,
  ): Promise<ChannelDecision> {
    const inAppKey = getNotificationConfigKey(type, 'in_app');
    const emailKey = getNotificationConfigKey(type, 'email');

    const configurations = await this.prisma.profileConfiguration.findMany({
      where: {
        key: {
          in: [inAppKey, emailKey],
        },
      },
      include: {
        profile: {
          where: { profileId: receiverProfileId },
          select: { isEnabled: true },
        },
      },
    });

    const resolveFlag = (key: string): boolean => {
      const configuration = configurations.find((item) => item.key === key);
      if (!configuration || configuration.isDisabled) {
        return true;
      }

      const userPreference = configuration.profile[0];
      return userPreference ? userPreference.isEnabled : true;
    };

    return {
      inAppAllowed: resolveFlag(inAppKey),
      emailAllowed: resolveFlag(emailKey),
    };
  }

  async handleDispatch(payload: NotificationEventPayload): Promise<void> {
    if (!payload?.receiverProfileId || !payload?.type) {
      return;
    }

    if (payload.actorProfileId && payload.actorProfileId === payload.receiverProfileId) {
      return;
    }

    const receiverProfile = await this.prisma.profile.findUnique({
      where: { id: payload.receiverProfileId },
      select: {
        id: true,
        username: true,
        displayName: true,
        user: {
          select: {
            email: true,
            disabled: true,
          },
        },
      },
    });

    if (!receiverProfile || receiverProfile.user.disabled) {
      return;
    }

    const { inAppAllowed, emailAllowed } = await this.evaluateChannels(
      receiverProfile.id,
      payload.type,
    );

    if (!inAppAllowed && !emailAllowed) {
      return;
    }

    const formatted = formatNotificationEvent(payload);

    if (inAppAllowed) {
      const notification = await this.prisma.notification.create({
        data: {
          profileId: receiverProfile.id,
          type: payload.type,
          title: formatted.title,
          message: formatted.message,
          data: formatted.data,
        },
      });

      this.realtimeEmitter.emitNotificationToProfile(receiverProfile.id, notification);
    }

    if (emailAllowed && receiverProfile.user.email) {
      await this.mailService.sendNotificationEmail({
        to: receiverProfile.user.email,
        recipientName: receiverProfile.displayName ?? receiverProfile.username,
        title: formatted.title,
        message: formatted.message,
        previewText: payload.preview,
        actionPath: formatted.actionPath,
        actionLabel: formatted.actionLabel,
      });
    }
  }
}
