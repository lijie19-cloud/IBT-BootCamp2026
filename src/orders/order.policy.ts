import type { SafeUser } from '../auth/user.types.js';
import type { Order, OrderStatus } from './order.types.js';
import { Injectable } from '@nestjs/common';

export type OrderAction = 'read' | 'cancel' | 'updateStatus';

function assertNever(action: never): never {
  throw new Error(`Unhandled order action: ${String(action)}`);
}

@Injectable()
export class OrderPolicy {
  can(user: SafeUser, order: Order, action: OrderAction, nextStatus?: OrderStatus): boolean {
    if (user.roles.includes('staff')) return true;

    switch (action) {
      case 'read':
        return this.read(user, order);
      case 'cancel':
        return this.cancel(user, order);
      case 'updateStatus':
        return nextStatus !== undefined && this.updateStatus(user, order, nextStatus);
      default:
        return assertNever(action);
    }
  }

  read(user: SafeUser, order: Order): boolean {
    return user.roles.includes('customer') && order.customerId === user.id;
  }

  cancel(user: SafeUser, order: Order): boolean {
    return user.roles.includes('customer') && order.customerId === user.id && order.status === 'PENDING';
  }

  updateStatus(user: SafeUser, order: Order, nextStatus: OrderStatus): boolean {
    return user.roles.includes('courier')
      && order.courierId === user.id
      && order.status === 'ON_THE_WAY'
      && nextStatus === 'DELIVERED';
  }
}
