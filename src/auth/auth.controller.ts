import { Body, Controller, Get, HttpCode, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service.js';
import { CredentialsDto, RefreshDto } from './auth.dto.js';
import { Public } from './public.decorator.js';
import { Throttle } from '@nestjs/throttler';
import type { SafeUser } from './user.types.js';

type AuthRequest = Request & { user: SafeUser };

@Controller('auth')
@ApiTags('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register')
  @ApiOperation({ summary: 'Register a customer account' })
  register(@Body() body: CredentialsDto) { return this.auth.register(body.email, body.password); }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Log in and receive access and refresh tokens' })
  login(@Body() body: CredentialsDto) { return this.auth.login(body.email, body.password); }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({ summary: 'Rotate access and refresh tokens' })
  refresh(@Body() body: RefreshDto) { return this.auth.refresh(body.refreshToken); }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Return the authenticated user' })
  me(@Req() request: AuthRequest) { return request.user; }

  @Post('logout')
  @HttpCode(204)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke the current refresh token' })
  logout(@Req() request: AuthRequest): Promise<void> {
    return this.auth.logout(request.user.id);
  }
}
