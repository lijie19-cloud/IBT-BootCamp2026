import { CanActivate, ConflictException, ExecutionContext, Injectable, NotFoundException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { SafeUser } from '../auth/user.types.js';
import { ORDER_POLICY_ACTION } from './check-policy.decorator.js';
import type { OrderAction } from './order.policy.js';
import { OrderPolicy as OrderPolicyClass } from './order.policy.js';
import type { Order } from './order.types.js';
import { ORDER_STATUSES } from './order.types.js';
import type { UpdateStatusDto } from './dto/update-status.dto.js';
import { OrdersService } from './orders.service.js';

export type OrderRequest = Request & {
  user: SafeUser;
  order?: Order;
  body?: UpdateStatusDto;
};

@Injectable()
export class OrderPolicyGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly orders: OrdersService,
    private readonly policy: OrderPolicyClass,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const declaredAction = this.reflector.get<OrderAction>(ORDER_POLICY_ACTION, context.getHandler());
    if (!declaredAction) return true;

    const request = context.switchToHttp().getRequest<OrderRequest>();
    const orderId = Number(request.params.id);
    if (!Number.isInteger(orderId)) return true;
    if (declaredAction === 'updateStatus'
      && !ORDER_STATUSES.includes(request.body?.status as (typeof ORDER_STATUSES)[number])) return true;
    const order = this.orders.findOne(orderId);
    request.order = order;

    const action: OrderAction = declaredAction === 'updateStatus' && request.body?.status === 'CANCELLED'
      ? 'cancel'
      : declaredAction;
    const allowed = this.policy.can(request.user, order, action, request.body?.status);
    if (allowed) return true;

    if (action === 'read') throw new NotFoundException('Order not found');
    if (action === 'cancel' && request.user.roles.includes('customer') && order.customerId === request.user.id) {
      throw new ConflictException('Only a pending order can be cancelled');
    }
    if (action === 'updateStatus' && request.user.roles.includes('courier') && order.courierId === request.user.id) {
      throw new ConflictException('Couriers may only move ON_THE_WAY orders to DELIVERED');
    }
    throw new NotFoundException('Order not found');
  }
}

