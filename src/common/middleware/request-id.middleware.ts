import { randomUUID } from 'node:crypto';
import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import type { TimedRequest } from '../logging/request-log.js';

export const requestContext = new AsyncLocalStorage<{ requestId: string }>();

@Injectable()
export class RequestIdMiddleware {
  use(request: Request, response: Response, next: NextFunction): void {
    const pinoRequestId = (request as Request & { id?: string }).id;
    const suppliedId = request.headers['x-request-id'];
    const requestId = pinoRequestId || (typeof suppliedId === 'string' && suppliedId.trim()
      ? suppliedId
      : randomUUID());

    request.headers['x-request-id'] = requestId;
    (request as TimedRequest).requestStartedAt = Date.now();
    response.setHeader('x-request-id', requestId);
    requestContext.run({ requestId }, next);
  }
}
