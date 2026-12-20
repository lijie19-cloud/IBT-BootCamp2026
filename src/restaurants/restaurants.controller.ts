import { Controller, Get, Inject, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../auth/public.decorator.js';
import { RESTAURANT_REPOSITORY } from './restaurant.repository.js';
import type { RestaurantRepository } from './restaurant.repository.js';
import { paginate, PaginationQuery } from '../common/pagination.js';

@Controller('restaurants')
@ApiTags('restaurants')
export class RestaurantsController {
  constructor(
    @Inject(RESTAURANT_REPOSITORY)
    private readonly restaurants: RestaurantRepository,
  ) {}

  @Get()
  @Public()
  @Throttle({ default: { limit: 500, ttl: 60_000 } })
  @ApiOperation({ summary: 'List restaurants' })
  @ApiResponse({ status: 200, description: 'The restaurant collection.' })
  @ApiResponse({ status: 500, description: 'An unexpected server error occurred.' })
  findAll(@Query() query: PaginationQuery) {
    return paginate(this.restaurants.all(), query);
  }
}
