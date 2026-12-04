import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import { ERROR_MESSAGES } from '../constants/messages.constants';
import { WS_EVENTS } from '../constants/ws.constants';
import { AuthenticatedSocket } from '../types/authenticated-socket.type';

@Catch()
export class WsExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const client = host.switchToWs().getClient<AuthenticatedSocket>();

    let statusCode = 500;
    let message: unknown = ERROR_MESSAGES.INTERNAL_SERVER_ERROR;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      message =
        typeof exceptionResponse === 'object' &&
        exceptionResponse !== null &&
        'message' in exceptionResponse
          ? (exceptionResponse as Record<string, unknown>).message
          : exception.message || ERROR_MESSAGES.INTERNAL_SERVER_ERROR;
    } else if (exception instanceof WsException) {
      statusCode = 400;
      const wsError = exception.getError();
      message =
        typeof wsError === 'object' && wsError !== null && 'message' in wsError
          ? (wsError as Record<string, unknown>).message
          : wsError;
    }

    client.emit(WS_EVENTS.ERROR, {
      statusCode,
      message,
      timestamp: new Date().toISOString(),
    });
  }
}
