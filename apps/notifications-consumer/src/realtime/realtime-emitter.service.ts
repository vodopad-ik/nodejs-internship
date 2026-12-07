import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Emitter } from '@socket.io/redis-emitter';
import Redis from 'ioredis';
import {
  getProfileRoom,
  NOTIFICATION_NEW_EVENT,
  REDIS_HOST_DEFAULT,
  REDIS_PORT_DEFAULT,
} from './constants/realtime.constants';

@Injectable()
export class RealtimeEmitterService implements OnModuleInit, OnModuleDestroy {
  private emitter?: Emitter;
  private readonly logger = new Logger(RealtimeEmitterService.name);
  private redisClient?: Redis;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit(): void {
    const host = this.configService.get<string>('REDIS_HOST', REDIS_HOST_DEFAULT);
    const port = Number(this.configService.get<number>('REDIS_PORT', REDIS_PORT_DEFAULT));

    this.redisClient = new Redis({ host, port });
    this.redisClient.on('error', (error: Error) => {
      this.logger.error(`Redis emitter client error: ${error.message}`);
    });

    this.emitter = new Emitter(this.redisClient);
  }

  async onModuleDestroy(): Promise<void> {
    if (this.redisClient) {
      await this.redisClient.quit();
    }
  }

  emitNotificationToProfile(profileId: string, notification: unknown): void {
    if (!this.emitter) {
      return;
    }

    this.emitter.to(getProfileRoom(profileId)).emit(NOTIFICATION_NEW_EVENT, notification);
  }
}
