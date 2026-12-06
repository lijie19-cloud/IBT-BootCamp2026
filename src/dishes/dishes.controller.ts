import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { DishesService } from './dishes.service.js';
import { CreateDishDto } from './dto/create-dish.dto.js';
import { FindDishesQuery } from './dto/find-dishes-query.dto.js';

@Controller('dishes')
@ApiTags('dishes')
export class DishesController {
  constructor(private readonly dishesService: DishesService) {}

  @Get()
  @ApiOperation({ summary: 'List dishes with optional filtering and field projection' })
  @ApiResponse({ status: 200, description: 'The dish collection.' })
  @ApiResponse({ status: 400, description: 'The query parameters are invalid.' })
  @ApiResponse({ status: 401, description: 'The x-api-key header is missing.' })
  @ApiResponse({ status: 403, description: 'The API key is invalid.' })
  @ApiResponse({ status: 500, description: 'An unexpected server error occurred.' })
  findAll(@Query() query: FindDishesQuery) {
    return this.dishesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a dish by ID' })
  @ApiResponse({ status: 200, description: 'The requested dish.' })
  @ApiResponse({ status: 400, description: 'The dish ID is not a whole number.' })
  @ApiResponse({ status: 401, description: 'The x-api-key header is missing.' })
  @ApiResponse({ status: 403, description: 'The API key is invalid.' })
  @ApiResponse({ status: 404, description: 'No dish exists with this ID.' })
  @ApiResponse({ status: 500, description: 'An unexpected server error occurred.' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.dishesService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a dish for an existing restaurant' })
  @ApiResponse({ status: 201, description: 'The dish was created; Location identifies it.' })
  @ApiResponse({ status: 400, description: 'The body is invalid.' })
  @ApiResponse({ status: 401, description: 'The x-api-key header is missing.' })
  @ApiResponse({ status: 403, description: 'The API key is invalid.' })
  @ApiResponse({ status: 404, description: 'The selected restaurant does not exist.' })
  @ApiResponse({ status: 500, description: 'An unexpected server error occurred.' })
  create(@Body() dto: CreateDishDto, @Res({ passthrough: true }) response: Response) {
    const dish = this.dishesService.create(dto);
    response.location(`/api/v1/dishes/${dish.id}`);
    return dish;
  }
}
