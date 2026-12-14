import type { OrderStatus } from './order.types.js';

/** An order fact emitted after its status has been persisted. */
export interface OrderStatusChangedEvent {
  orderId: number;
  status: OrderStatus;
  customerId: string;
  restaurantId: number;
}
