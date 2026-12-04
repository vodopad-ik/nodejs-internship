import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { ChatsController } from './chats.controller';
import { ChatsGateway } from './chats.gateway';
import { ChatsService } from './chats.service';
import { MessagesService } from './messages.service';

@Module({
  imports: [UsersModule, AuthModule],
  controllers: [ChatsController],
  providers: [ChatsService, MessagesService, ChatsGateway],
  exports: [ChatsService, MessagesService, ChatsGateway],
})
export class ChatsModule {}
