import { Controller, Get, Inject } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { RESTAURANT_REPOSITORY } from './restaurant.repository.js';
import type { RestaurantRepository } from './restaurant.repository.js';

@Controller('restaurants')
@ApiTags('restaurants')
export class RestaurantsController {
  constructor(
    @Inject(RESTAURANT_REPOSITORY)
    private readonly restaurants: RestaurantRepository,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List restaurants' })
  @ApiResponse({ status: 200, description: 'The restaurant collection.' })
  @ApiResponse({ status: 401, description: 'The x-api-key header is missing.' })
  @ApiResponse({ status: 403, description: 'The API key is invalid.' })
  @ApiResponse({ status: 500, description: 'An unexpected server error occurred.' })
  findAll() {
    return this.restaurants.all();
  }
}
