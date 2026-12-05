import { IsIn } from 'class-validator';
import { ORDER_STATUSES } from '../order.types.js';
import type { OrderStatus } from '../order.types.js';

export class UpdateStatusDto {
  @IsIn(ORDER_STATUSES)
  status!: OrderStatus;
}
