import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  HttpException,
  Param,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { ERROR_MESSAGES } from '../common/constants/messages.constants';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { SignUpDto } from './dto/signup.dto';

const DEFAULT_CLIENT_APP_URL = 'http://localhost:3002';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @Post('signup')
  async signUp(@Body() dto: SignUpDto) {
    return this.authService.handleSignUp(dto);
  }

  @Post('login')
  async login(@Body() dto: LoginDto) {
    return this.authService.handleLogin(dto);
  }

  @Post('refresh')
  async refresh(@Body('refreshToken') refreshToken: string) {
    return this.authService.handleRefresh(refreshToken);
  }

  @Post('logout')
  async logout(
    @Body('refreshToken') refreshToken: string,
    @Headers('authorization') authHeader?: string,
  ) {
    const accessToken = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : undefined;
    return this.authService.handleLogout(refreshToken, accessToken);
  }

  @Get('login/:provider')
  async handleOAuthLogin(@Param('provider') provider: string, @Res() res: Response) {
    const redirectUrl = await this.authService.handleOAuthInit(provider);
    res.redirect(redirectUrl);
  }

  @Get(':provider/callback')
  async handleOAuthCallback(
    @Param('provider') provider: string,
    @Query('code') code: string | undefined,
    @Query('error') oauthError: string | undefined,
    @Query('format') format: string | undefined,
    @Res() res: Response,
  ) {
    const clientAppUrl = this.configService.get<string>('CLIENT_APP_URL') || DEFAULT_CLIENT_APP_URL;

    if (format === 'json') {
      if (!code) {
        throw new BadRequestException(oauthError || ERROR_MESSAGES.FAILED_TO_EXCHANGE_OAUTH_CODE);
      }
      const tokens = await this.authService.handleOAuthCallback(provider, code);
      res.status(200).json(tokens);
      return;
    }

    if (oauthError || !code) {
      const errorMessage = oauthError || 'OAuth authorization was cancelled';
      res.redirect(`${clientAppUrl}/login?error=${encodeURIComponent(errorMessage)}`);
      return;
    }

    try {
      const tokens = await this.authService.handleOAuthCallback(provider, code);
      const fragment = new URLSearchParams({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      });
      res.redirect(`${clientAppUrl}/auth/callback#${fragment.toString()}`);
    } catch (error) {
      const message =
        error instanceof HttpException
          ? error.message
          : ERROR_MESSAGES.FAILED_TO_EXCHANGE_OAUTH_CODE;
      res.redirect(`${clientAppUrl}/login?error=${encodeURIComponent(message)}`);
    }
  }
}
