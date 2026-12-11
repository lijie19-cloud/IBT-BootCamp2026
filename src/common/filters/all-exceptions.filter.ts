import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import {
  DishNotFoundError,
  RestaurantNotFoundForDishError,
} from '../../dishes/dish.errors.js';
import {
  DishNotFoundForOrderError,
  DishNotOnRestaurantMenuError,
  InvalidTransitionError,
  OrderNotFoundError,
  RestaurantClosedError,
  RestaurantNotFoundForOrdersError,
} from '../../orders/orders.errors.js';

type Translation = { statusCode: number; message: string };

const DOMAIN_ERRORS = new Map<Function, (error: Error) => Translation>([
  [DishNotFoundError, (error) => ({ statusCode: 404, message: error.message })],
  [RestaurantNotFoundForDishError, (error) => ({ statusCode: 404, message: error.message })],
  [DishNotFoundForOrderError, (error) => ({ statusCode: 404, message: error.message })],
  [OrderNotFoundError, (error) => ({ statusCode: 404, message: error.message })],
  [RestaurantNotFoundForOrdersError, (error) => ({ statusCode: 404, message: error.message })],
  [RestaurantClosedError, (error) => ({ statusCode: 409, message: error.message })],
  [InvalidTransitionError, (error) => ({ statusCode: 409, message: error.message })],
  [DishNotOnRestaurantMenuError, (error) => ({ statusCode: 422, message: error.message })],
]);

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly logger?: PinoLogger) {
    this.logger?.setContext(AllExceptionsFilter.name);
  }

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<Request>();
    const response = context.getResponse<Response>();
    const translated = this.translate(exception);
    const requestIdHeader = request.headers['x-request-id'];
    const requestId = typeof requestIdHeader === 'string' && requestIdHeader.trim()
      ? requestIdHeader
      : randomUUID();
    response.setHeader('x-request-id', requestId);

    if (translated.statusCode >= 500) {
      this.logger?.error({
        requestId,
        error: exception instanceof Error ? exception.stack : String(exception),
      }, 'Unhandled request error');
    }

    response.status(translated.statusCode).json({
      statusCode: translated.statusCode,
      message: translated.message,
      path: request.originalUrl || request.url,
      timestamp: new Date().toISOString(),
      requestId,
    });
  }

  private translate(exception: unknown): Translation {
    if (exception instanceof Error && 'code' in exception && exception.code === 'LIMIT_FILE_SIZE') {
      return { statusCode: HttpStatus.PAYLOAD_TOO_LARGE, message: 'Image must be no larger than 2097152 bytes' };
    }
    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      if (statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
        return { statusCode, message: 'An unexpected error occurred. Please try again later.' };
      }

      const body: unknown = exception.getResponse();
      const message = typeof body === 'string'
        ? body
        : body && typeof body === 'object' && 'message' in body
          ? (body as { message: unknown }).message
          : exception.message;
      return {
        statusCode,
        message: Array.isArray(message)
          ? message.map(String).join(' ')
          : typeof message === 'string' ? message : exception.message,
      };
    }

    if (exception instanceof Error) {
      const translateDomainError = DOMAIN_ERRORS.get(exception.constructor);
      if (translateDomainError) return translateDomainError(exception);
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'An unexpected error occurred. Please try again later.',
    };
  }
}
