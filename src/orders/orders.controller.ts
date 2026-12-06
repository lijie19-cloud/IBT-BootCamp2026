import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Roles } from '../common/decorators/roles.decorator.js';
import { ParseAreaPipe } from '../common/pipes/parse-area.pipe.js';
import type { Area } from '../common/pipes/parse-area.pipe.js';
import { OrdersService } from './orders.service.js';
import { FindOrdersQuery } from './dto/find-orders-query.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';
import { CreateOrderDto } from './dto/create-order.dto.js';

@Controller()
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get('orders')
  findAll(@Query() query: FindOrdersQuery) {
    return this.ordersService.findAll(query);
  }

  @Get('orders/by-area')
  findByArea(@Query('area', ParseAreaPipe) area: Area) {
    return this.ordersService.findAll({ ...new FindOrdersQuery(), area: [area] });
  }

  @Post('orders')
  create(@Body() dto: CreateOrderDto, @Res({ passthrough: true }) response: Response) {
    const order = this.ordersService.create(dto);
    response.location(`/api/v1/orders/${order.id}`);
    return order;
  }

  @Get('restaurants/:id/orders')
  findForRestaurant(@Param('id', ParseIntPipe) id: number, @Query() query: FindOrdersQuery) {
    return this.ordersService.findAll(query, id);
  }

  @Patch('orders/:id')
  updateStatus(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateStatusDto) {
    return this.ordersService.updateStatus(id, dto);
  }

  @Get('orders/:id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.ordersService.findOne(id);
  }

  @Delete('orders/:id')
  @HttpCode(204)
  @Roles('staff')
  remove(@Param('id', ParseIntPipe) id: number): void {
    this.ordersService.remove(id);
  }
}
