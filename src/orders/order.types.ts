export const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'READY',
  'ON_THE_WAY',
  'CANCELLED',
  'DELIVERED',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface OrderLine {
  readonly dishId: number;
  readonly name: string;
  readonly quantity: number;
  readonly unitPriceSantim: number;
}

export interface Order {
  readonly id: number;
  readonly restaurantId: number;
  readonly customerId: string;
  readonly courierId: string | null;
  customerName: string;
  area: string;
  status: OrderStatus;
  totalSantim: number;
  lines?: OrderLine[];
}
