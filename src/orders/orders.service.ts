import { RestaurantRepository } from '../restaurants/restaurant.repository.js';
import { OrderRepository } from './order.repository.js';
import { Order } from './order.types.js';
import { Page } from './page.js';
import { FindOrdersQuery } from './dto/find-orders-query.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';
import { OrderNotFoundError, RestaurantNotFoundForOrdersError } from './orders.errors.js';

export class OrdersService {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly restaurantRepository: RestaurantRepository,
  ) {}

  findAll(query: FindOrdersQuery, restaurantId?: number): Page<Order> {
    if (restaurantId !== undefined && !this.restaurantRepository.byId(restaurantId)) {
      throw new RestaurantNotFoundForOrdersError(restaurantId);
    }

    const rows = restaurantId === undefined
      ? this.orderRepository.all()
      : this.orderRepository.byRestaurantId(restaurantId);
    const filtered = rows.filter((order) =>
      (query.status === undefined || query.status.includes(order.status)) &&
      (query.area === undefined || query.area.some((area) => order.area.toLowerCase() === area.toLowerCase())),
    );
    const descending = query.sort.startsWith('-');
    const field = (descending ? query.sort.slice(1) : query.sort) as 'id' | 'totalSantim' | 'restaurantId' | 'status' | 'area';
    filtered.sort((a, b) => {
      const left = a[field];
      const right = b[field];
      const comparison = typeof left === 'string' && typeof right === 'string'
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

  updateStatus(id: number, dto: UpdateStatusDto): Order {
    const order = this.findOne(id);
    return this.orderRepository.save({ ...order, status: dto.status });
  }

  remove(id: number): void {
    this.orderRepository.remove(id);
  }
}
