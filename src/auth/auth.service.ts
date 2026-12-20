import { ConflictException, Injectable, UnauthorizedException, Inject } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, timingSafeEqual } from 'node:crypto';
import * as argon2 from 'argon2';
import { USER_REPOSITORY } from './user.repository.js';
import type { UserRepository } from './user.repository.js';
import { toSafeUser, type User, type UserRole } from './user.types.js';
import { ACCESS_TOKEN_SECRET, REFRESH_TOKEN_SECRET } from './token-secrets.js';
import { appConfig } from '../config/configuration.js';

const INVALID_CREDENTIALS = 'Invalid email or password';
const accessTokenTtlSeconds = appConfig.accessTokenTtlSeconds;

@Injectable()
export class AuthService {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    private readonly jwt: JwtService,
  ) {}

  async register(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();
    if (await this.users.findByEmail(normalizedEmail)) throw new ConflictException('Email is already registered');
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    try {
      const user = await this.users.create({
        email: normalizedEmail,
        passwordHash,
        roles: ['customer'],
        refreshHash: null,
      });
      return { user: toSafeUser(user), ...(await this.issueTokens(user)) };
    } catch (error) {
      if (error instanceof Error && error.message === 'User already exists') {
        throw new ConflictException('Email is already registered');
      }
      throw error;
    }
  }

  async login(email: string, password: string) {
    const user = await this.users.findByEmail(email.trim().toLowerCase());
    let valid = false;
    if (user) {
      try { valid = await argon2.verify(user.passwordHash, password); } catch { valid = false; }
    }
    if (!user || !valid) throw new UnauthorizedException(INVALID_CREDENTIALS);
    return { user: toSafeUser(user), ...(await this.issueTokens(user)) };
  }

  async refresh(refreshToken: string) {
    let claims: { sub?: string; email?: string; roles?: UserRole[] };
    try {
      claims = await this.jwt.verifyAsync(refreshToken, {
        secret: REFRESH_TOKEN_SECRET,
        algorithms: ['HS256'],
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
    if (!claims.sub) throw new UnauthorizedException('Invalid refresh token');
    const user = await this.users.findById(claims.sub);
    const suppliedHash = this.hash(refreshToken);
    const storedHash = user?.refreshHash;
    if (!user || !storedHash || !this.safeEqual(storedHash, suppliedHash)) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    return { user: toSafeUser(user), ...(await this.issueTokens(user)) };
  }

  async me(userId: string) {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedException();
    return toSafeUser(user);
  }

  async logout(userId: string): Promise<void> {
    await this.users.updateRefreshHash(userId, null);
  }

  private async issueTokens(user: User) {
    const payload = {
      sub: user.id,
      email: user.email,
      roles: user.roles,
      ...(user.restaurantId === undefined ? {} : { restaurantId: user.restaurantId }),
    };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(payload, { secret: ACCESS_TOKEN_SECRET, algorithm: 'HS256', expiresIn: accessTokenTtlSeconds }),
      this.jwt.signAsync(payload, { secret: REFRESH_TOKEN_SECRET, algorithm: 'HS256', expiresIn: '7d' }),
    ]);
    await this.users.updateRefreshHash(user.id, this.hash(refreshToken));
    return { accessToken, refreshToken };
  }

  private hash(value: string): string {
    return createHash('sha256').update(value).digest('hex');
  }

  private safeEqual(left: string, right: string): boolean {
    const a = Buffer.from(left, 'hex');
    const b = Buffer.from(right, 'hex');
    return a.length === b.length && timingSafeEqual(a, b);
  }
}
