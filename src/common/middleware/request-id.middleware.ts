import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import type { TimedRequest } from '../logging/request-log.js';

@Injectable()
export class RequestIdMiddleware {
  use(request: Request, response: Response, next: NextFunction): void {
    const suppliedId = request.headers['x-request-id'];
    const requestId = typeof suppliedId === 'string' && suppliedId.trim()
      ? suppliedId
      : randomUUID();

    request.headers['x-request-id'] = requestId;
    (request as TimedRequest).requestStartedAt = Date.now();
    response.setHeader('x-request-id', requestId);
    next();
  }
}
