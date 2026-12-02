export const CHAT_WS_EVENTS = {
  CHAT_JOIN: 'chat:join',
  CHAT_LEAVE: 'chat:leave',
  MESSAGE_SEND: 'message:send',
  MESSAGE_EDIT: 'message:edit',
  MESSAGE_DELETE: 'message:delete',
  TYPING_START: 'typing:start',
  TYPING_STOP: 'typing:stop',
  MESSAGE_NEW: 'message:new',
  MESSAGE_UPDATED: 'message:updated',
  MESSAGE_DELETED: 'message:deleted',
  TYPING_UPDATE: 'typing:update',
  CHAT_CREATED: 'chat:created',
  CHAT_UPDATED: 'chat:updated',
  PARTICIPANT_REMOVED: 'participant:removed',
} as const;

export const getChatRoom = (chatId: string) => `chat:${chatId}`;
export const getProfileRoom = (profileId: string) => `profile:${profileId}`;
