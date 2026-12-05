import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Res, UseFilters } from '@nestjs/common';
import type { Response } from 'express';

import { DishesService } from './dishes.service.js';
import { CreateDishDto } from './dto/create-dish.dto.js';
import { DishErrorsFilter } from './dish-errors.filter.js';
import { FindDishesQuery } from './dto/find-dishes-query.dto.js';

@Controller('dishes')
@UseFilters(DishErrorsFilter)
export class DishesController {
  constructor(private readonly dishesService: DishesService) {}

  @Get()
  findAll(@Query() query: FindDishesQuery) {
    return this.dishesService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.dishesService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateDishDto, @Res({ passthrough: true }) response: Response) {
    const dish = this.dishesService.create(dto);
    response.location(`/api/v1/dishes/${dish.id}`);
    return dish;
  }
}
