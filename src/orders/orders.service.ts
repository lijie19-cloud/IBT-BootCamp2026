import { RestaurantRepository } from '../restaurants/restaurant.repository.js';
import { OrderRepository } from './order.repository.js';
import { Order, OrderStatus } from './order.types.js';
import { Page } from './page.js';
import { FindOrdersQuery } from './dto/find-orders-query.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';
import { OrderNotFoundError, RestaurantNotFoundForOrdersError } from './orders.errors.js';

export class OrdersService {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly restaurantRepository: RestaurantRepository,
  ) {}

  findAll(query: FindOrdersQuery, restaurantId?: number, status?: OrderStatus): Page<Order> {
    if (restaurantId !== undefined && !this.restaurantRepository.byId(restaurantId)) {
      throw new RestaurantNotFoundForOrdersError(restaurantId);
    }

    const rows = restaurantId === undefined
      ? this.orderRepository.all()
      : this.orderRepository.byRestaurantId(restaurantId);
    const filtered = rows.filter((order) =>
      (status === undefined || order.status === status) &&
      (query.status === undefined || order.status === query.status) &&
      (query.area === undefined || order.area.toLowerCase() === query.area.toLowerCase()),
    );
    filtered.sort((a, b) => (a.id - b.id) * (query.sort === 'asc' ? 1 : -1));

    return {
      data: filtered.slice(query.offset, query.offset + query.limit),
      total: filtered.length,
      limit: query.limit,
      offset: query.offset,
    };
  }

  findPending(query: FindOrdersQuery): Page<Order> {
    return this.findAll(query, undefined, 'PENDING');
  }

  findOne(id: number): Order {
    const order = this.orderRepository.byId(id);
    if (!order) throw new OrderNotFoundError(id);
    return order;
  }

  updateStatus(id: number, dto: UpdateStatusDto): Order {
    const order = this.findOne(id);
    return this.orderRepository.save({ ...order, status: dto.status });
  }

  remove(id: number): void {
    this.findOne(id);
    this.orderRepository.remove(id);
  }
}
