import { Module } from '@nestjs/common';
import { RestaurantsController } from './restaurants.controller.js';

import {
  RESTAURANT_REPOSITORY,
  InMemoryRestaurantRepository,
} from './restaurant.repository.js';

@Module({
  controllers: [RestaurantsController],
  providers: [
    {
      provide: RESTAURANT_REPOSITORY,
      useClass: InMemoryRestaurantRepository,
    },
  ],

  exports: [RESTAURANT_REPOSITORY],
})
export class RestaurantsModule {}
