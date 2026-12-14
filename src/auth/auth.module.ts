import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtStrategy } from './jwt.strategy.js';
import { USER_REPOSITORY } from './user.repository.js';
import { InMemoryUserRepository } from './users.repository.js';

@Module({
  imports: [JwtModule.register({}), PassportModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
    { provide: USER_REPOSITORY, useClass: InMemoryUserRepository },
  ],
  exports: [USER_REPOSITORY, JwtModule],
})
export class AuthModule {}
