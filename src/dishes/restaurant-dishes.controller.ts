import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/public.decorator.js';
import { DishesService } from './dishes.service.js';
import { PaginationQuery } from '../common/pagination.js';

@Controller('restaurants')
@ApiTags('restaurants')
export class RestaurantDishesController {
  constructor(private readonly dishes: DishesService) {}

  @Get(':id/dishes')
  @Public()
  @ApiOperation({ summary: 'List dishes on a restaurant menu' })
  findAll(@Param('id', ParseIntPipe) id: number, @Query() query: PaginationQuery) {
    return this.dishes.forRestaurant(id, query);
  }
}
