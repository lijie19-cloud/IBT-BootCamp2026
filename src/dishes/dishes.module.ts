import { Module } from '@nestjs/common';

import { DishesController } from './dishes.controller.js';
import { RestaurantDishesController } from './restaurant-dishes.controller.js';
import { DishPolicy } from './dish.policy.js';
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

  controllers: [DishesController, RestaurantDishesController],

  providers: [
    DishPolicy,
    {
      provide: DISH_REPOSITORY,
      useClass: InMemoryDishRepository,
    },

    {
      provide: DishesService,

      useFactory: (
        dishRepository: DishRepository,
        restaurantRepository: RestaurantRepository,
        policy: DishPolicy,
      ) => {
        return new DishesService(dishRepository, restaurantRepository, policy);
      },

      inject: [DISH_REPOSITORY, RESTAURANT_REPOSITORY, DishPolicy],
    },
  ],
  exports: [DISH_REPOSITORY, DishesService],
})
export class DishesModule {}
