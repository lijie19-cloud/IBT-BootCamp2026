import type { ExecutionContext } from '@nestjs/common';
import type { PinoLogger } from 'nestjs-pino';
import type { Request } from 'express';

export type TimedRequest = Request & { requestStartedAt?: number };

export function logRejectedRequest(
  logger: PinoLogger,
  context: ExecutionContext,
  request: TimedRequest,
  statusCode: number,
): void {
  logger.warn({
    method: request.method,
    path: (request.route?.path as string | undefined) ?? '[unmatched]',
    handler: `${context.getClass().name}.${context.getHandler().name}`,
    outcome: `error:${statusCode}`,
    durationMs: Date.now() - (request.requestStartedAt ?? Date.now()),
    requestId: request.headers['x-request-id'] ?? null,
  }, 'Request rejected');
}
