import { Module } from '@nestjs/common';
import { MailModule } from '../mail/mail.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { NotificationsConsumerController } from './notifications-consumer.controller';
import { NotificationsConsumerService } from './notifications-consumer.service';

@Module({
  imports: [MailModule, RealtimeModule],
  controllers: [NotificationsConsumerController],
  providers: [NotificationsConsumerService],
})
export class NotificationsConsumerModule {}
