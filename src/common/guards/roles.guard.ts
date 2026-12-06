import { CanActivate, ExecutionContext, ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { ROLES_KEY, Role } from '../decorators/roles.decorator.js';
import { logRejectedRequest } from '../logging/request-log.js';
import type { TimedRequest } from '../logging/request-log.js';

type UserRequest = Request & { user?: { roles?: string[] } };

@Injectable()
export class RolesGuard implements CanActivate {
  private readonly logger = new Logger(RolesGuard.name);

  constructor(private readonly reflector: Reflector) {}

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
