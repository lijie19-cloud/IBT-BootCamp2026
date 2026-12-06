import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Response } from 'express';
import { catchError, tap, throwError } from 'rxjs';
import type { TimedRequest } from '../logging/request-log.js';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler) {
    const request = context.switchToHttp().getRequest<Request & TimedRequest>();
    const response = context.switchToHttp().getResponse<Response>();
    const startedAt = request.requestStartedAt ?? Date.now();
    const handler = `${context.getClass().name}.${context.getHandler().name}`;
    const log = (outcome: string) => this.logger.log(JSON.stringify({
      method: request.method,
      path: request.originalUrl || request.url,
      handler,
      outcome,
      durationMs: Date.now() - startedAt,
      requestId: request.headers['x-request-id'] ?? null,
    }));

    return next.handle().pipe(
      tap(() => log(`success:${response.statusCode}`)),
      catchError((error: unknown) => {
        const outcome = typeof error === 'object' && error !== null && 'getStatus' in error &&
          typeof error.getStatus === 'function'
          ? `error:${error.getStatus()}`
          : 'error:500';
        log(outcome);
        return throwError(() => error);
      }),
    );
  }
}
