import { DefaultEventsMap, Socket } from 'socket.io';

export interface WsUserPayload {
  userId: string;
  profileId: string;
  email: string;
}

export interface SocketData {
  user?: WsUserPayload;
}

export type AuthenticatedSocket = Socket<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  SocketData
>;
