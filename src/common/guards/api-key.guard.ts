import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { logRejectedRequest } from '../logging/request-log.js';
import type { TimedRequest } from '../logging/request-log.js';

type ApiRequest = TimedRequest & { user?: { roles: string[] } };

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly logger: PinoLogger) {
    this.logger.setContext(ApiKeyGuard.name);
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<ApiRequest>();
    const suppliedKey = request.headers['x-api-key'];

    if (typeof suppliedKey !== 'string' || !suppliedKey.trim()) {
      logRejectedRequest(this.logger, context, request, 401);
      throw new UnauthorizedException('x-api-key is required');
    }

    const apiKey = process.env.API_KEY;
    const staffApiKey = process.env.STAFF_API_KEY;
    if (apiKey && suppliedKey === apiKey) {
      request.user = { roles: [] };
      return true;
    }
    if (staffApiKey && suppliedKey === staffApiKey) {
      request.user = { roles: ['staff'] };
      return true;
    }

    logRejectedRequest(this.logger, context, request, 403);
    throw new ForbiddenException('Invalid API key');
  }
}
