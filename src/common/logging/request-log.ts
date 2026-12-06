import type { ExecutionContext, Logger } from '@nestjs/common';
import type { Request } from 'express';

export type TimedRequest = Request & { requestStartedAt?: number };

export function logRejectedRequest(
  logger: Logger,
  context: ExecutionContext,
  request: TimedRequest,
  statusCode: number,
): void {
  logger.log(JSON.stringify({
    method: request.method,
    path: request.originalUrl || request.url,
    handler: `${context.getClass().name}.${context.getHandler().name}`,
    outcome: `error:${statusCode}`,
    durationMs: Date.now() - (request.requestStartedAt ?? Date.now()),
    requestId: request.headers['x-request-id'] ?? null,
  }));
}
