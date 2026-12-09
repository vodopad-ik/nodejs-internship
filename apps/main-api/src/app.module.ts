import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AssetsModule } from './assets/assets.module';
import { AuthModule } from './auth/auth.module';
import { ChatsModule } from './chats/chats.module';
import { CommentsModule } from './comments/comments.module';
import { FollowsModule } from './follows/follows.module';
import { NotificationsProducerModule } from './notifications/notifications-producer.module';
import { NotificationsModule } from './notifications/notifications.module';
import { PostsModule } from './posts/posts.module';
import { PrismaModule } from './prisma/prisma.module';
import { ProfileConfigurationsModule } from './profile-configurations/profile-configurations.module';
import { ProfilesModule } from './profiles/profiles.module';
import { StorageModule } from './storage/storage.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    NotificationsProducerModule,
    UsersModule,
    AuthModule,
    ProfilesModule,
    AssetsModule,
    StorageModule,
    PostsModule,
    FollowsModule,
    CommentsModule,
    ChatsModule,
    NotificationsModule,
    ProfileConfigurationsModule,
  ],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}
