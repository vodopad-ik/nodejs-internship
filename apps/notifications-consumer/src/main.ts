import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';
import {
  NOTIFICATIONS_PREFETCH_COUNT,
  NOTIFICATIONS_QUEUE_DEFAULT,
  NOTIFICATIONS_RMQ_URL_DEFAULT,
} from './notifications/constants/notifications.constants';

async function bootstrap(): Promise<void> {
  const logger = new Logger('NotificationsConsumerBootstrap');
  const rmqUrl = process.env.RABBITMQ_URL ?? NOTIFICATIONS_RMQ_URL_DEFAULT;
  const rmqQueue = process.env.RABBITMQ_NOTIFICATIONS_QUEUE ?? NOTIFICATIONS_QUEUE_DEFAULT;

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(AppModule, {
    transport: Transport.RMQ,
    options: {
      urls: [rmqUrl],
      queue: rmqQueue,
      noAck: false,
      prefetchCount: NOTIFICATIONS_PREFETCH_COUNT,
      queueOptions: {
        durable: true,
      },
    },
  });

  app.enableShutdownHooks();
  await app.listen();
  logger.log(`Notifications Consumer listening on RabbitMQ queue "${rmqQueue}"`);
}

bootstrap();
