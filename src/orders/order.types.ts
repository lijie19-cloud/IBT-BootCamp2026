export const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'READY',
  'CANCELLED',
  'DELIVERED',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface Order {
  readonly id: number;
  readonly restaurantId: number;
  customerName: string;
  area: string;
  status: OrderStatus;
  totalSantim: number;
}
