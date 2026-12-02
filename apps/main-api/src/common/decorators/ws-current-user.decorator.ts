import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthenticatedSocket } from '../types/authenticated-socket.type';

export const WsCurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext) => {
  const client = ctx.switchToWs().getClient<AuthenticatedSocket>();
  return client.data?.user;
});
