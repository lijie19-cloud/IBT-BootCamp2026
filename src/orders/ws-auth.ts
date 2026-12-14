import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '../auth/user.repository.js';
import { ACCESS_TOKEN_SECRET } from '../auth/token-secrets.js';
import type { SafeUser, UserRole } from '../auth/user.types.js';
import { Inject } from '@nestjs/common';

type AccessClaims = {
  sub?: string;
  email?: string;
  roles?: UserRole[];
  restaurantId?: number;
};

@Injectable()
export class WsAuthService {
  constructor(
    private readonly jwt: JwtService,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
  ) {}

  async authenticate(token: unknown): Promise<SafeUser> {
    if (typeof token !== 'string' || token.length === 0)
      throw new Error('unauthorized');
    const claims = await this.jwt.verifyAsync<AccessClaims>(token, {
      secret: ACCESS_TOKEN_SECRET,
      algorithms: ['HS256'],
    });
    if (!claims.sub || !claims.email || !Array.isArray(claims.roles))
      throw new Error('unauthorized');
    const user = await this.users.findById(claims.sub);
    if (
      !user ||
      user.email !== claims.email ||
      user.roles.join(',') !== claims.roles.join(',') ||
      user.restaurantId !== claims.restaurantId
    )
      throw new Error('unauthorized');
    return {
      id: user.id,
      email: user.email,
      roles: [...user.roles],
      ...(user.restaurantId === undefined
        ? {}
        : { restaurantId: user.restaurantId }),
    };
  }
}
