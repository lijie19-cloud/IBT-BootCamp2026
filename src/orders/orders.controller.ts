import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Query, UseFilters } from '@nestjs/common';
import { OrdersService } from './orders.service.js';
import { FindOrdersQuery } from './dto/find-orders-query.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';
import { OrdersErrorsFilter } from './orders-errors.filter.js';

@Controller()
@UseFilters(OrdersErrorsFilter)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get('orders')
  findAll(@Query() query: FindOrdersQuery) {
    return this.ordersService.findAll(query);
  }

  @Get('orders/pending')
  findPending(@Query() query: FindOrdersQuery) {
    return this.ordersService.findPending(query);
  }

  @Get('restaurants/:id/orders')
  findForRestaurant(@Param('id', ParseIntPipe) id: number, @Query() query: FindOrdersQuery) {
    return this.ordersService.findAll(query, id);
  }

  @Patch('orders/:id/status')
  updateStatus(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateStatusDto) {
    return this.ordersService.updateStatus(id, dto);
  }

  @Get('orders/:id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.ordersService.findOne(id);
  }

  @Delete('orders/:id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): void {
    this.ordersService.remove(id);
  }
}
