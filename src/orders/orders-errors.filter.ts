import { ArgumentsHost, Catch, ExceptionFilter, NotFoundException } from '@nestjs/common';
import { Response } from 'express';
import { OrderNotFoundError, RestaurantNotFoundForOrdersError } from './orders.errors.js';

@Catch(OrderNotFoundError, RestaurantNotFoundForOrdersError)
export class OrdersErrorsFilter implements ExceptionFilter {
  catch(exception: OrderNotFoundError | RestaurantNotFoundForOrdersError, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const error = new NotFoundException(exception.message);
    response.status(404).json(error.getResponse());
  }
}
