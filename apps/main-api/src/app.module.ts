import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AssetsModule } from './assets/assets.module';
import { AuthModule } from './auth/auth.module';
import { ChatsModule } from './chats/chats.module';
import { CommentsModule } from './comments/comments.module';
import { FollowsModule } from './follows/follows.module';
import { NotificationsProducerModule } from './notifications/notifications-producer.module';
import { PostsModule } from './posts/posts.module';
import { PrismaModule } from './prisma/prisma.module';
import { StorageModule } from './storage/storage.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    NotificationsProducerModule,
    UsersModule,
    AuthModule,
    AssetsModule,
    StorageModule,
    PostsModule,
    FollowsModule,
    CommentsModule,
    ChatsModule,
  ],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}
