import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query, Req, Res } from '@nestjs/common';
import type { Response } from 'express';
import type { OrderRequest } from './order-policy.guard.js';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CheckPolicy } from './check-policy.decorator.js';
import { ParseAreaPipe } from '../common/pipes/parse-area.pipe.js';
import type { Area } from '../common/pipes/parse-area.pipe.js';
import { OrdersService } from './orders.service.js';
import { FindOrdersQuery } from './dto/find-orders-query.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';
import { CreateOrderDto } from './dto/create-order.dto.js';

@Controller()
@ApiTags('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get('orders')
  @Roles('customer', 'staff')
  @ApiOperation({ summary: 'List orders with filtering, pagination, and sorting' })
  @ApiResponse({ status: 200, description: 'A page of orders.' })
  @ApiResponse({ status: 400, description: 'A filter, limit, offset, or sort value is invalid.' })
  @ApiResponse({ status: 500, description: 'An unexpected server error occurred.' })
  findAll(@Query() query: FindOrdersQuery, @Req() request: OrderRequest) {
    return this.ordersService.findAll(query, undefined, request.user);
  }

  @Get('orders/by-area')
  @Roles('customer', 'staff')
  @ApiOperation({ summary: 'List orders for a supported delivery area' })
  @ApiResponse({ status: 200, description: 'A page of matching orders.' })
  @ApiResponse({ status: 400, description: 'The area is missing or unsupported.' })
  @ApiResponse({ status: 500, description: 'An unexpected server error occurred.' })
  findByArea(@Query('area', ParseAreaPipe) area: Area, @Req() request: OrderRequest) {
    const query = new FindOrdersQuery();
    query.area = [area];
    return this.ordersService.findAll(query, undefined, request.user);
  }

  @Post('orders')
  @Roles('customer')
  @ApiOperation({ summary: 'Place an order from dishes on a restaurant menu' })
  @ApiResponse({ status: 201, description: 'The order was created and its total was calculated from menu prices.' })
  @ApiResponse({ status: 400, description: 'The request body is invalid.' })
  @ApiResponse({ status: 404, description: 'The restaurant or one of the dishes does not exist.' })
  @ApiResponse({ status: 409, description: 'The restaurant is closed.' })
  @ApiResponse({ status: 422, description: 'A selected dish is not on the restaurant menu.' })
  @ApiResponse({ status: 503, description: 'The confirmation could not be persisted because the job queue is unavailable.' })
  @ApiResponse({ status: 500, description: 'An unexpected server error occurred.' })
  async create(@Body() dto: CreateOrderDto, @Req() request: OrderRequest, @Res({ passthrough: true }) response: Response) {
    const order = await this.ordersService.create(dto, request.user.id);
    response.location(`/api/v1/orders/${order.id}`);
    return order;
  }

  @Get('restaurants/:id/orders')
  @Roles('customer', 'staff')
  @ApiOperation({ summary: 'List orders for a restaurant' })
  @ApiResponse({ status: 200, description: 'A page of orders belonging to the restaurant.' })
  @ApiResponse({ status: 400, description: 'The restaurant ID or query is invalid.' })
  @ApiResponse({ status: 404, description: 'The restaurant does not exist.' })
  @ApiResponse({ status: 500, description: 'An unexpected server error occurred.' })
  findForRestaurant(@Param('id', ParseIntPipe) id: number, @Query() query: FindOrdersQuery, @Req() request: OrderRequest) {
    return this.ordersService.findAll(query, id, request.user);
  }

  @Patch('orders/:id')
  @Roles('customer', 'courier', 'staff')
  @CheckPolicy('updateStatus')
  @ApiOperation({ summary: 'Advance an order to a permitted status' })
  @ApiResponse({ status: 200, description: 'The order status was updated.' })
  @ApiResponse({ status: 400, description: 'The order ID or requested status is invalid.' })
  @ApiResponse({ status: 404, description: 'The order does not exist.' })
  @ApiResponse({ status: 409, description: 'The status transition is not allowed.' })
  @ApiResponse({ status: 500, description: 'An unexpected server error occurred.' })
  updateStatus(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateStatusDto, @Req() request: OrderRequest) {
    return this.ordersService.updateStatus(id, dto, request.order);
  }

  @Get('orders/:id')
  @Roles('customer', 'staff')
  @CheckPolicy('read')
  @ApiOperation({ summary: 'Get an order by ID' })
  @ApiResponse({ status: 200, description: 'The requested order.' })
  @ApiResponse({ status: 400, description: 'The order ID is not a whole number.' })
  @ApiResponse({ status: 404, description: 'The order does not exist.' })
  @ApiResponse({ status: 500, description: 'An unexpected server error occurred.' })
  findOne(@Req() request: OrderRequest) {
    return request.order;
  }

  @Delete('orders/:id')
  @Roles('staff')
  @ApiOperation({ summary: 'Delete an order (staff role required)' })
  @ApiResponse({ status: 204, description: 'The order was deleted or already absent.' })
  @ApiResponse({ status: 400, description: 'The order ID is not a whole number.' })
  @ApiResponse({ status: 500, description: 'An unexpected server error occurred.' })
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): void {
    this.ordersService.remove(id);
  }
}
