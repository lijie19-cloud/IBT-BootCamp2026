import type { INestApplication } from '@nestjs/common';
import helmet from 'helmet';
import express from 'express';
import type { ErrorRequestHandler, NextFunction, Request, Response } from 'express';
import { RequestIdMiddleware } from './middleware/request-id.middleware.js';

export const MAX_BODY_SIZE = '100kb';

export function configureSecurityMiddleware(app: INestApplication): void {
  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.disable('x-powered-by');
  app.use(helmet());

  const allowedOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:3000,http://127.0.0.1:3000')
    .split(',').map((origin) => origin.trim()).filter(Boolean);
  app.enableCors({
    origin: (origin: string | undefined, callback: (error: Error | null, allow?: boolean) => void) =>
      callback(null, !origin || allowedOrigins.includes(origin)),
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type', 'X-Request-Id'],
    exposedHeaders: ['X-Request-Id'],
  });

  const requestIds = new RequestIdMiddleware();
  app.use((request: Request, response: Response, next: NextFunction) =>
    requestIds.use(request, response, next));
  app.use(express.json({ limit: MAX_BODY_SIZE }));
  app.use(express.urlencoded({ extended: false, limit: MAX_BODY_SIZE }));
  const bodyParserErrors: ErrorRequestHandler = (error: unknown, request, response, next) => {
    if (!error || typeof error !== 'object' || !('status' in error)) return next(error);
    const statusCode = Number((error as { status: unknown }).status);
    if (statusCode !== 400 && statusCode !== 413) return next(error);
    const requestId = request.headers['x-request-id'] as string;
    response.status(statusCode).json({
      statusCode,
      message: statusCode === 413 ? 'Request body must not exceed 100kb.' : 'Invalid request body.',
      path: request.originalUrl || request.url,
      timestamp: new Date().toISOString(),
      requestId,
    });
  };
  app.use(bodyParserErrors);
}
