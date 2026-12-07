import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import {
  NOTIFICATIONS_QUEUE_DEFAULT,
  NOTIFICATIONS_RMQ_CLIENT,
  NOTIFICATIONS_RMQ_URL_DEFAULT,
} from './constants/notifications.constants';
import { NotificationsProducerService } from './notifications-producer.service';

@Global()
@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: NOTIFICATIONS_RMQ_CLIENT,
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.RMQ,
          options: {
            urls: [configService.get<string>('RABBITMQ_URL', NOTIFICATIONS_RMQ_URL_DEFAULT)],
            queue: configService.get<string>(
              'RABBITMQ_NOTIFICATIONS_QUEUE',
              NOTIFICATIONS_QUEUE_DEFAULT,
            ),
            queueOptions: {
              durable: true,
            },
          },
        }),
      },
    ]),
  ],
  providers: [NotificationsProducerService],
  exports: [NotificationsProducerService],
})
export class NotificationsProducerModule {}
