import { INestApplicationContext, Logger } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import Redis from 'ioredis';
import { ServerOptions } from 'socket.io';

export class RedisIoAdapter extends IoAdapter {
  private adapterConstructor: ReturnType<typeof createAdapter>;
  private readonly logger = new Logger(RedisIoAdapter.name);
  private pubClient?: Redis;
  private subClient?: Redis;

  constructor(
    app: INestApplicationContext,
    private readonly corsOrigins: string[] = [
      'http://localhost:3002',
      'http://localhost:3000',
      'https://my-app.com',
    ],
  ) {
    super(app);
  }

  async connectToRedis(host: string, port: number): Promise<void> {
    this.pubClient = new Redis({ host, port });
    this.subClient = this.pubClient.duplicate();

    this.pubClient.on('error', (error) => {
      this.logger.error(`Redis pub client error: ${error.message}`);
    });

    this.subClient.on('error', (error) => {
      this.logger.error(`Redis sub client error: ${error.message}`);
    });

    this.adapterConstructor = createAdapter(this.pubClient, this.subClient);
  }

  createIOServer(port: number, options?: ServerOptions) {
    const server = super.createIOServer(port, {
      ...options,
      cors: { origin: this.corsOrigins, credentials: true },
    });
    server.adapter(this.adapterConstructor);
    return server;
  }
}
