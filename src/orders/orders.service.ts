import { Order } from './order.types.js';
import { OrderStatus } from './order.types.js';
import { Page } from './page.js';
import { FindOrdersQuery } from './dto/find-orders-query.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';
import type { CreateOrderDto } from './dto/create-order.dto.js';
import type { DishRepository } from '../dishes/dish.repository.js';
import { OrderRepository } from './order.repository.js';
import { RestaurantRepository } from '../restaurants/restaurant.repository.js';
import { PinoLogger } from 'nestjs-pino';
import { requestContext } from '../common/middleware/request-id.middleware.js';
import type { SafeUser } from '../auth/user.types.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { OrderStatusChangedEvent } from './order.events.js';
import {
  DishNotFoundForOrderError,
  DishNotOnRestaurantMenuError,
  InvalidTransitionError,
  OrderNotFoundError,
  RestaurantClosedError,
  RestaurantNotFoundForOrdersError,
} from './orders.errors.js';
import { ServiceUnavailableException } from '@nestjs/common';

const ALLOWED_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY', 'CANCELLED'],
  READY: ['ON_THE_WAY'],
  ON_THE_WAY: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};
export class OrdersService {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly restaurantRepository: RestaurantRepository,
    private readonly dishRepository: DishRepository,
    private readonly logger: PinoLogger,
    private readonly notifications: NotificationsService,
    private readonly events: EventEmitter2,
  ) {}

  async create(dto: CreateOrderDto, customerId: string): Promise<Order> {
    // Guard 1: establish that the requested restaurant exists.
    const restaurant = this.restaurantRepository.byId(dto.restaurantId);
    if (!restaurant)
      throw new RestaurantNotFoundForOrdersError(dto.restaurantId);

    // Guard 2: a valid restaurant can still refuse work while it is closed.
    if (!restaurant.isOpen) throw new RestaurantClosedError(restaurant.id);

    // Guard 3: resolve every dish before checking its restaurant relationship.
    const dishes = dto.lines.map((line) => {
      const dish = this.dishRepository.byId(line.dishId);
      if (!dish) throw new DishNotFoundForOrderError(line.dishId);
      return dish;
    });
    const unrelatedDish = dishes.find(
      (dish) => dish.restaurantId !== restaurant.id,
    );
    if (unrelatedDish) {
      throw new DishNotOnRestaurantMenuError(unrelatedDish.id, restaurant.id);
    }

    // Guard 4: compute the amount from trusted menu prices, then persist.
    const totalSantim = dto.lines.reduce(
      (total, line, index) =>
        total + dishes[index]!.priceSantim * line.quantity,
      0,
    );
    const id =
      Math.max(0, ...this.orderRepository.all().map((order) => order.id)) + 1;
    const order = this.orderRepository.save({
      id,
      restaurantId: restaurant.id,
      customerId,
      courierId: null,
      customerName: dto.customerName,
      area: dto.area,
      status: 'PENDING',
      totalSantim,
      lines: dto.lines.map((line, index) => ({
        dishId: line.dishId,
        name: dishes[index]!.name,
        quantity: line.quantity,
        unitPriceSantim: dishes[index]!.priceSantim,
      })),
    });
    this.logger.info(
      { requestId: requestContext.getStore()?.requestId, orderId: order.id },
      'Order created',
    );
    try {
      await this.notifications.orderPlaced(order);
    } catch (error) {
      this.orderRepository.remove(order.id);
      this.logger.error({ orderId: order.id }, 'Order rolled back because notification could not be queued');
      throw new ServiceUnavailableException('Order could not be accepted; please retry');
    }
    return order;
  }

  findAll(
    query: FindOrdersQuery,
    restaurantId?: number,
    user?: SafeUser,
  ): Page<Order> {
    if (
      restaurantId !== undefined &&
      !this.restaurantRepository.byId(restaurantId)
    ) {
      throw new RestaurantNotFoundForOrdersError(restaurantId);
    }

    const scopedRows =
      restaurantId === undefined
        ? this.orderRepository.all()
        : this.orderRepository.byRestaurantId(restaurantId);
    const rows =
      !user || user.roles.includes('staff')
        ? scopedRows
        : user.roles.includes('customer')
          ? scopedRows.filter((order) => order.customerId === user.id)
          : [];
    const filtered = rows.filter(
      (order) =>
        (query.status === undefined || query.status.includes(order.status)) &&
        (query.area === undefined ||
          query.area.some(
            (area) => order.area.toLowerCase() === area.toLowerCase(),
          )),
    );
    const descending = query.sort.startsWith('-');
    const field = (descending ? query.sort.slice(1) : query.sort) as
      'id' | 'totalSantim' | 'restaurantId' | 'status' | 'area';
    filtered.sort((a, b) => {
      const left = a[field];
      const right = b[field];
      const comparison =
        typeof left === 'string' && typeof right === 'string'
          ? left.localeCompare(right)
          : Number(left) - Number(right);
      return comparison * (descending ? -1 : 1);
    });

    return {
      data: filtered.slice(query.offset, query.offset + query.limit),
      total: filtered.length,
      limit: query.limit,
      offset: query.offset,
    };
  }

  findOne(id: number): Order {
    const order = this.orderRepository.byId(id);
    if (!order) throw new OrderNotFoundError(id);
    return order;
  }

  updateStatus(id: number, dto: UpdateStatusDto, loadedOrder?: Order): Order {
    const order = loadedOrder ?? this.findOne(id);
    if (!ALLOWED_TRANSITIONS[order.status].includes(dto.status)) {
      throw new InvalidTransitionError(order.status, dto.status);
    }
    const updated = this.orderRepository.save({ ...order, status: dto.status });
    const event: OrderStatusChangedEvent = {
      orderId: updated.id,
      status: updated.status,
      customerId: updated.customerId,
      restaurantId: updated.restaurantId,
    };
    this.events.emit('order.status-changed', event);
    return updated;
  }

  remove(id: number): void {
    this.orderRepository.remove(id);
  }
}
