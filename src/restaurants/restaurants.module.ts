import { Module } from '@nestjs/common';

import {
  RESTAURANT_REPOSITORY,
  InMemoryRestaurantRepository,
} from './restaurant.repository.js';

@Module({
  providers: [
    {
      provide: RESTAURANT_REPOSITORY,
      useClass: InMemoryRestaurantRepository,
    },
  ],

  exports: [RESTAURANT_REPOSITORY],
})
export class RestaurantsModule {}
