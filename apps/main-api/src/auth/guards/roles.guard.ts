import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { ERROR_MESSAGES } from '../../common/constants/messages.constants';
import { ROLES_KEY } from '../../common/decorators/roles.decorator';
import { PrismaService } from '../../prisma/prisma.service';

interface RequestWithUser {
  user?: {
    userId?: string;
    role?: Role;
  };
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const userId = request.user?.userId;
    if (!userId) {
      throw new ForbiddenException(ERROR_MESSAGES.FORBIDDEN_RESOURCE);
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, disabled: true },
    });

    if (!user || user.disabled || !requiredRoles.includes(user.role)) {
      throw new ForbiddenException(ERROR_MESSAGES.FORBIDDEN_RESOURCE);
    }

    if (request.user) {
      request.user.role = user.role;
    }

    return true;
  }
}
