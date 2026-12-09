import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ERROR_MESSAGES } from '../common/constants/messages.constants';
import { PrismaService } from '../prisma/prisma.service';
import { isProfileRecoveryExpired } from '../profiles/constants/profiles.constants';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { SignUpDto } from './dto/signup.dto';

export interface AuthTokensPayload {
  user: {
    id: string;
    email: string;
    displayName?: string;
  };
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  private readonly authServiceUrl =
    process.env.AUTH_SERVICE_URL || 'http://localhost:3001/internal/auth';

  constructor(
    private readonly usersService: UsersService,
    private readonly prisma: PrismaService,
  ) {}

  private async ensureAccountNotExpired(
    userId: string,
    refreshToken: string,
    accessToken: string,
  ): Promise<void> {
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
      select: { deletedAt: true },
    });

    if (profile?.deletedAt && isProfileRecoveryExpired(profile.deletedAt)) {
      await this.handleLogout(refreshToken, accessToken).catch(() => undefined);
      throw new ForbiddenException(ERROR_MESSAGES.PROFILE_RECOVERY_EXPIRED);
    }
  }

  async handleSignUp(dto: SignUpDto): Promise<AuthTokensPayload> {
    if (dto.username) {
      const existingProfile = await this.prisma.profile.findUnique({
        where: { username: dto.username },
      });
      if (existingProfile) {
        throw new BadRequestException(ERROR_MESSAGES.USERNAME_ALREADY_TAKEN);
      }
    }

    const res = await fetch(`${this.authServiceUrl}/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: dto.email,
        password: dto.password,
      }),
    });

    const data = (await res.json()) as AuthTokensPayload & {
      error?: string;
      message?: string;
    };
    if (!res.ok) {
      throw new BadRequestException(
        data.error || data.message || ERROR_MESSAGES.REGISTRATION_FAILED,
      );
    }

    const emailUsername = (dto.email.split('@')[0] ?? 'user').replace(/[^a-zA-Z0-9._]/g, '_');
    let username = dto.username || emailUsername;

    if (!dto.username) {
      const taken = await this.prisma.profile.findUnique({ where: { username } });
      if (taken) {
        username = `${username}_${Math.floor(1000 + Math.random() * 9000)}`;
      }
    }

    await this.usersService.create({
      id: data.user.id,
      email: dto.email,
      username,
      displayName: dto.displayName,
      birthday: dto.birthday,
      avatarUrl: dto.avatarUrl,
    });

    return {
      user: data.user,
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
    };
  }

  async handleLogin(dto: LoginDto): Promise<AuthTokensPayload> {
    const res = await fetch(`${this.authServiceUrl}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(dto),
    });

    const data = (await res.json()) as AuthTokensPayload & {
      error?: string;
      message?: string;
    };
    if (!res.ok) {
      throw new UnauthorizedException(
        data.error || data.message || ERROR_MESSAGES.INVALID_CREDENTIALS,
      );
    }

    await this.ensureAccountNotExpired(data.user.id, data.refreshToken, data.accessToken);

    return {
      user: data.user,
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
    };
  }

  async validateToken(accessToken: string): Promise<{
    valid: boolean;
    userId: string;
    email: string;
  }> {
    const res = await fetch(`${this.authServiceUrl}/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ accessToken }),
    });

    const data = (await res.json()) as {
      valid?: boolean;
      userId?: string;
      email?: string;
      message?: string;
    };
    if (!res.ok || !data.userId || !data.email) {
      throw new UnauthorizedException(data.message || ERROR_MESSAGES.INVALID_OR_EXPIRED_TOKEN);
    }
    return {
      valid: Boolean(data.valid),
      userId: data.userId,
      email: data.email,
    };
  }

  async handleRefresh(refreshToken: string): Promise<{
    accessToken: string;
    refreshToken: string;
  }> {
    const res = await fetch(`${this.authServiceUrl}/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken }),
    });

    const data = (await res.json()) as {
      accessToken?: string;
      refreshToken?: string;
      error?: string;
    };
    if (!res.ok || !data.accessToken || !data.refreshToken) {
      throw new UnauthorizedException(data.error || ERROR_MESSAGES.FAILED_TO_REFRESH_TOKEN);
    }
    return {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
    };
  }

  async handleLogout(refreshToken: string, accessToken?: string) {
    const res = await fetch(`${this.authServiceUrl}/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken, accessToken }),
    });

    const data = (await res.json()) as { success?: boolean; error?: string };
    if (!res.ok) {
      throw new BadRequestException(data.error || ERROR_MESSAGES.LOGOUT_FAILED);
    }
    return data;
  }

  async handleOAuthInit(provider: string) {
    const res = await fetch(`${this.authServiceUrl}/oauth/initiate?provider=${provider}`);
    const data = (await res.json()) as { url?: string; error?: string };
    if (!res.ok || !data.url) {
      throw new BadRequestException(data.error || ERROR_MESSAGES.FAILED_TO_INITIATE_OAUTH);
    }
    return data.url;
  }

  async handleOAuthCallback(provider: string, code: string): Promise<AuthTokensPayload> {
    const res = await fetch(`${this.authServiceUrl}/oauth/exchange-code`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ provider, code }),
    });

    const data = (await res.json()) as AuthTokensPayload & { error?: string };
    if (!res.ok) {
      throw new BadRequestException(data.error || ERROR_MESSAGES.FAILED_TO_EXCHANGE_OAUTH_CODE);
    }

    const existingUser = await this.usersService.findOne(data.user.id).catch(() => null);
    if (!existingUser) {
      const rawUsername = (data.user.email.split('@')[0] ?? 'user').replace(/[^a-zA-Z0-9._]/g, '_');
      let username = rawUsername;
      const taken = await this.prisma.profile.findUnique({ where: { username } });
      if (taken) {
        username = `${username}_${Math.floor(1000 + Math.random() * 9000)}`;
      }

      await this.usersService.create({
        id: data.user.id,
        email: data.user.email,
        username,
        displayName: data.user.displayName,
      });
    } else {
      await this.ensureAccountNotExpired(data.user.id, data.refreshToken, data.accessToken);
    }

    return {
      user: data.user,
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
    };
  }
}
