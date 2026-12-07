import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MailModule } from './mail/mail.module';
import { NotificationsConsumerModule } from './notifications/notifications-consumer.module';
import { PrismaModule } from './prisma/prisma.module';
import { RealtimeModule } from './realtime/realtime.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env', '../main-api/.env'],
    }),
    PrismaModule,
    MailModule,
    RealtimeModule,
    NotificationsConsumerModule,
  ],
})
export class AppModule {}
