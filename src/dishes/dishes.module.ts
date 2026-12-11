import { Module } from '@nestjs/common';

import { DishesController } from './dishes.controller.js';
import { DishesService } from './dishes.service.js';

import { DISH_REPOSITORY, DishRepository } from './dish.repository.js';

import { InMemoryDishRepository } from './dishes.repository.js';

import { RestaurantsModule } from '../restaurants/restaurants.module.js';

import {
  RESTAURANT_REPOSITORY,
  RestaurantRepository,
} from '../restaurants/restaurant.repository.js';

@Module({
  imports: [RestaurantsModule],

  controllers: [DishesController],

  providers: [
    {
      provide: DISH_REPOSITORY,
      useClass: InMemoryDishRepository,
    },

    {
      provide: DishesService,

      useFactory: (
        dishRepository: DishRepository,
        restaurantRepository: RestaurantRepository,
      ) => {
        return new DishesService(dishRepository, restaurantRepository);
      },

      inject: [DISH_REPOSITORY, RESTAURANT_REPOSITORY],
    },
  ],
  exports: [DISH_REPOSITORY, DishesService],
})
export class DishesModule {}
