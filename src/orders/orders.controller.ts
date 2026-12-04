import { Body, Controller, Get, NotFoundException, Param, ParseIntPipe, Post } from "@nestjs/common";
import { CreateOrderDto } from "./create-order.dto";
import { OrderNotFoundError } from "./order.errors";
import { OrderService } from "./order.service";

@Controller("orders")
export class OrdersController {
  constructor(private readonly orders: OrderService) {}

  @Get()
  all() {
    return this.orders.all();
  }

  @Get(":id")
  find(@Param("id", ParseIntPipe) id: number) {
    try {
      return this.orders.find(id);
    } catch (error) {
      if (error instanceof OrderNotFoundError) throw new NotFoundException(error.message);
      throw error;
    }
  }

  @Post()
  create(@Body() dto: CreateOrderDto) {
    return this.orders.create({
      name: dto.customer,
      area: dto.area,
      total: dto.totalSantim,
      ...(dto.teleBirrPhone ? { teleBirrPhone: dto.teleBirrPhone } : {}),
    });
  }
}
