import { Controller, Get, Inject } from '@nestjs/common';
import { RESTAURANT_REPOSITORY } from './restaurant.repository.js';
import type { RestaurantRepository } from './restaurant.repository.js';

@Controller('restaurants')
export class RestaurantsController {
  constructor(
    @Inject(RESTAURANT_REPOSITORY)
    private readonly restaurants: RestaurantRepository,
  ) {}

  @Get()
  findAll() {
    return this.restaurants.all();
  }
}
