import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PinoLogger } from 'nestjs-pino';
import type { Request } from 'express';
import { ROLES_KEY, Role } from '../decorators/roles.decorator.js';
import { logRejectedRequest } from '../logging/request-log.js';
import type { TimedRequest } from '../logging/request-log.js';

type UserRequest = Request & { user?: { roles?: string[] } };

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly logger: PinoLogger) {
    this.logger.setContext(RolesGuard.name);
  }

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles?.length) return true;

    const request = context.switchToHttp().getRequest<UserRequest & TimedRequest>();
    const allowed = requiredRoles.some((role) => request.user?.roles?.includes(role));
    if (!allowed) {
      logRejectedRequest(this.logger, context, request, 403);
      throw new ForbiddenException('Insufficient role');
    }
    return true;
  }
}
