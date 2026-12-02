import { Logger, UseFilters, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { Server } from 'socket.io';
import { AuthService } from '../auth/auth.service';
import { WsAuthGuard } from '../auth/guards/ws-auth.guard';
import { ERROR_MESSAGES } from '../common/constants/messages.constants';
import { WsCurrentUser } from '../common/decorators/ws-current-user.decorator';
import { WsExceptionFilter } from '../common/filters/ws-exception.filter';
import { AuthenticatedSocket, WsUserPayload } from '../common/types/authenticated-socket.type';
import { UsersService } from '../users/users.service';
import { ChatsService } from './chats.service';
import { CHAT_WS_EVENTS, getChatRoom, getProfileRoom } from './constants/chat-events.constants';
import { WsChatRoomDto } from './dto/ws-chat-room.dto';
import { WsDeleteMessageDto } from './dto/ws-delete-message.dto';
import { WsEditMessageDto } from './dto/ws-edit-message.dto';
import { WsSendMessageDto } from './dto/ws-send-message.dto';
import { ChatParticipantItem } from './mappers/chat.mapper';
import { MessagesService } from './messages.service';

interface SyncedChatPayload {
  isGroup: boolean;
  title: string | null;
  avatarUrl: string | null;
  participants: ChatParticipantItem[];
  [key: string]: unknown;
}

@WebSocketGateway()
@UseFilters(WsExceptionFilter)
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }))
@UseGuards(WsAuthGuard)
export class ChatsGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
    private readonly chatsService: ChatsService,
    private readonly messagesService: MessagesService,
  ) {}

  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ChatsGateway.name);

  private emitTyping(
    client: AuthenticatedSocket,
    user: WsUserPayload,
    chatId: string,
    isTyping: boolean,
  ) {
    const room = getChatRoom(chatId);
    if (!client.rooms.has(room)) {
      throw new WsException(ERROR_MESSAGES.NOT_CHAT_PARTICIPANT);
    }

    client.to(room).emit(CHAT_WS_EVENTS.TYPING_UPDATE, {
      chatId,
      profileId: user.profileId,
      isTyping,
    });
  }

  afterInit(server: Server) {
    server.use(async (socket: AuthenticatedSocket, next) => {
      const rawToken = socket.handshake.auth?.token ?? socket.handshake.headers.authorization;
      if (!rawToken || typeof rawToken !== 'string') {
        return next(new Error(ERROR_MESSAGES.AUTH_HEADER_MISSING));
      }

      const token = rawToken.startsWith('Bearer ') ? rawToken.slice(7).trim() : rawToken.trim();
      if (!token) {
        return next(new Error(ERROR_MESSAGES.INVALID_TOKEN_FORMAT));
      }

      try {
        const payload = await this.authService.validateToken(token);
        const profile = await this.usersService.getProfileByUserId(payload.userId);
        socket.data.user = { userId: payload.userId, profileId: profile.id, email: payload.email };
        next();
      } catch {
        next(new Error(ERROR_MESSAGES.INVALID_OR_EXPIRED_TOKEN));
      }
    });
  }

  async handleConnection(client: AuthenticatedSocket) {
    const user = client.data.user;
    if (!user) {
      client.disconnect(true);
      return;
    }

    const chatIds = await this.chatsService.getUserChatIds(user.profileId);
    await client.join([getProfileRoom(user.profileId), ...chatIds.map(getChatRoom)]);
    this.logger.log(
      `Socket connected: ${client.id} (profile: ${user.profileId}, chats: ${chatIds.length})`,
    );
  }

  handleDisconnect(client: AuthenticatedSocket) {
    const profileId = client.data?.user?.profileId ?? 'unknown';
    this.logger.log(`Socket disconnected: ${client.id} (profile: ${profileId})`);
  }

  @SubscribeMessage(CHAT_WS_EVENTS.CHAT_JOIN)
  async handleChatJoin(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() dto: WsChatRoomDto,
    @WsCurrentUser() user: WsUserPayload,
  ) {
    await this.chatsService.assertParticipant(dto.chatId, user.profileId);
    await client.join(getChatRoom(dto.chatId));

    return { joined: true, chatId: dto.chatId };
  }

  @SubscribeMessage(CHAT_WS_EVENTS.CHAT_LEAVE)
  async handleChatLeave(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() dto: WsChatRoomDto,
  ) {
    await client.leave(getChatRoom(dto.chatId));
    return { left: true, chatId: dto.chatId };
  }

  @SubscribeMessage(CHAT_WS_EVENTS.MESSAGE_SEND)
  async handleSendMessage(
    @MessageBody() dto: WsSendMessageDto,
    @WsCurrentUser() user: WsUserPayload,
  ) {
    const message = await this.messagesService.createMessage(user.userId, dto.chatId, dto);
    this.emitMessageNew(dto.chatId, message);
    return message;
  }

  @SubscribeMessage(CHAT_WS_EVENTS.MESSAGE_EDIT)
  async handleEditMessage(
    @MessageBody() dto: WsEditMessageDto,
    @WsCurrentUser() user: WsUserPayload,
  ) {
    const updatedMessage = await this.messagesService.updateMessage(
      user.userId,
      dto.chatId,
      dto.messageId,
      dto,
    );
    this.emitMessageUpdated(dto.chatId, updatedMessage);
    return updatedMessage;
  }

  @SubscribeMessage(CHAT_WS_EVENTS.MESSAGE_DELETE)
  async handleDeleteMessage(
    @MessageBody() dto: WsDeleteMessageDto,
    @WsCurrentUser() user: WsUserPayload,
  ) {
    const deletedMessage = await this.messagesService.deleteMessage(
      user.userId,
      dto.chatId,
      dto.messageId,
    );
    this.emitMessageDeleted(dto.chatId, deletedMessage);
    return deletedMessage;
  }

  @SubscribeMessage(CHAT_WS_EVENTS.TYPING_START)
  handleTypingStart(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() dto: WsChatRoomDto,
    @WsCurrentUser() user: WsUserPayload,
  ) {
    this.emitTyping(client, user, dto.chatId, true);
  }

  @SubscribeMessage(CHAT_WS_EVENTS.TYPING_STOP)
  handleTypingStop(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() dto: WsChatRoomDto,
    @WsCurrentUser() user: WsUserPayload,
  ) {
    this.emitTyping(client, user, dto.chatId, false);
  }

  emitMessageNew(chatId: string, message: unknown) {
    this.server.to(getChatRoom(chatId)).emit(CHAT_WS_EVENTS.MESSAGE_NEW, message);
  }

  emitMessageUpdated(chatId: string, message: unknown) {
    this.server.to(getChatRoom(chatId)).emit(CHAT_WS_EVENTS.MESSAGE_UPDATED, message);
  }

  emitMessageDeleted(chatId: string, message: unknown) {
    this.server.to(getChatRoom(chatId)).emit(CHAT_WS_EVENTS.MESSAGE_DELETED, message);
  }

  syncChatCreated(chatId: string, chat: SyncedChatPayload, participantProfileIds: string[]) {
    const chatRoom = getChatRoom(chatId);
    this.server.in(participantProfileIds.map(getProfileRoom)).socketsJoin(chatRoom);

    if (chat.isGroup) {
      this.server.to(chatRoom).emit(CHAT_WS_EVENTS.CHAT_CREATED, chat);
      return;
    }

    for (const receiverProfileId of participantProfileIds) {
      const partner = chat.participants.find(
        (participant) => participant.profileId !== receiverProfileId,
      );
      const personalizedChat = {
        ...chat,
        title: partner?.profile.displayName || partner?.profile.username || null,
        avatarUrl: partner?.profile.avatarUrl ?? null,
      };
      this.server
        .to(getProfileRoom(receiverProfileId))
        .emit(CHAT_WS_EVENTS.CHAT_CREATED, personalizedChat);
    }
  }

  syncParticipantsAdded(chatId: string, chat: unknown, addedProfileIds: string[]) {
    this.server.in(addedProfileIds.map(getProfileRoom)).socketsJoin(getChatRoom(chatId));
    this.server.to(getChatRoom(chatId)).emit(CHAT_WS_EVENTS.CHAT_UPDATED, chat);
  }

  syncParticipantRemoved(chatId: string, removedProfileId: string, newAdminProfileId?: string) {
    this.server.in(getProfileRoom(removedProfileId)).socketsLeave(getChatRoom(chatId));
    this.server
      .to(getProfileRoom(removedProfileId))
      .emit(CHAT_WS_EVENTS.PARTICIPANT_REMOVED, { chatId, profileId: removedProfileId });
    this.server.to(getChatRoom(chatId)).emit(CHAT_WS_EVENTS.CHAT_UPDATED, {
      chatId,
      removedProfileId,
      ...(newAdminProfileId && { newAdminProfileId }),
    });
  }

  emitChatUpdated(chatId: string, chat: unknown) {
    this.server.to(getChatRoom(chatId)).emit(CHAT_WS_EVENTS.CHAT_UPDATED, chat);
  }
}
