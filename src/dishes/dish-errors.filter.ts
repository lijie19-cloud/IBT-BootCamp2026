import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';

import {
  DishNotFoundError,
  RestaurantNotFoundForDishError,
} from './dish.errors.js';

@Catch(DishNotFoundError, RestaurantNotFoundForDishError)
export class DishErrorsFilter implements ExceptionFilter {
  catch(
    exception: DishNotFoundError | RestaurantNotFoundForDishError,
    host: ArgumentsHost,
  ): void {
    const response = host.switchToHttp().getResponse();

    response.status(404).json({
      statusCode: 404,
      message: exception.message,
    });
  }
}
