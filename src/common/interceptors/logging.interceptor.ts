import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import type { Response } from 'express';
import { catchError, tap, throwError } from 'rxjs';
import type { TimedRequest } from '../logging/request-log.js';
import { redactPhoneFields } from '../logging/redact-phone-fields.js';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: PinoLogger) {
    this.logger.setContext(LoggingInterceptor.name);
  }

  intercept(context: ExecutionContext, next: CallHandler) {
    if (context.getType() === 'ws') return next.handle();
    const request = context.switchToHttp().getRequest<Request & TimedRequest>();
    const response = context.switchToHttp().getResponse<Response>();
    const startedAt = request.requestStartedAt ?? Date.now();
    const handler = `${context.getClass().name}.${context.getHandler().name}`;
    const log = (outcome: string) =>
      this.logger.info(
        {
          method: request.method,
          path: request.originalUrl || request.url,
          headers: redactPhoneFields(request.headers),
          body: redactPhoneFields(request.body),
          handler,
          outcome,
          durationMs: Date.now() - startedAt,
          requestId: request.headers['x-request-id'] ?? null,
        },
        'Request completed',
      );

    return next.handle().pipe(
      tap(() => log(`success:${response.statusCode}`)),
      catchError((error: unknown) => {
        const outcome =
          typeof error === 'object' &&
          error !== null &&
          'getStatus' in error &&
          typeof error.getStatus === 'function'
            ? `error:${error.getStatus()}`
            : 'error:500';
        log(outcome);
        return throwError(() => error);
      }),
    );
  }
}
