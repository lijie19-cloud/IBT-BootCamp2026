import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Inject } from '@nestjs/common';
import { USER_REPOSITORY } from './user.repository.js';
import type { UserRepository } from './user.repository.js';
import type { UserRole } from './user.types.js';
import { ACCESS_TOKEN_SECRET } from './token-secrets.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(@Inject(USER_REPOSITORY) private readonly users: UserRepository) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: ACCESS_TOKEN_SECRET,
      algorithms: ['HS256'],
    });
  }

  async validate(payload: { sub?: string; email?: string; roles?: UserRole[]; restaurantId?: number }) {
    if (!payload.sub || !Array.isArray(payload.roles)) throw new UnauthorizedException();
    const user = await this.users.findById(payload.sub);
    if (!user || user.email !== payload.email || user.roles.join(',') !== payload.roles.join(',')
      || user.restaurantId !== payload.restaurantId) {
      throw new UnauthorizedException();
    }
    return {
      id: user.id,
      email: user.email,
      roles: [...user.roles],
      ...(user.restaurantId === undefined ? {} : { restaurantId: user.restaurantId }),
    };
  }
}
