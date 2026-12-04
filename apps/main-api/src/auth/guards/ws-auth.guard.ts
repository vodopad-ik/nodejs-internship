import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import { ERROR_MESSAGES } from '../../common/constants/messages.constants';
import { AuthenticatedSocket } from '../../common/types/authenticated-socket.type';

@Injectable()
export class WsAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const client = context.switchToWs().getClient<AuthenticatedSocket>();
    const authUser = client.data?.user;
    if (!authUser) {
      throw new WsException(ERROR_MESSAGES.INVALID_OR_EXPIRED_TOKEN);
    }
    return true;
  }
}
