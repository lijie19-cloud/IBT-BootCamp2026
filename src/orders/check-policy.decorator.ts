import { SetMetadata } from '@nestjs/common';
import type { OrderAction } from './order.policy.js';

export const ORDER_POLICY_ACTION = 'order-policy-action';

export const CheckPolicy = (action: OrderAction) => SetMetadata(ORDER_POLICY_ACTION, action);
