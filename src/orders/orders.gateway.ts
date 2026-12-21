import type { DishUpdatedEvent } from '../dishes/dish.events.js';
import { Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import type { SafeUser } from '../auth/user.types.js';
import { OrderPolicy } from './order.policy.js';
import { OrdersService } from './orders.service.js';
import type { OrderStatusChangedEvent } from './order.events.js';
import { WsAuthService } from './ws-auth.js';
import { appConfig } from '../config/configuration.js';

type OrdersSocket = Socket & { data: { user?: SafeUser } };
type WatchOrderPayload = { orderId?: number | string };

const wsOrigins = appConfig.corsOrigins;
const ORDER_NOT_FOUND = { status: 'error', message: 'Order not found' };

@WebSocketGateway({
  namespace: '/orders',
  cors: { origin: wsOrigins, credentials: true },
})
export class OrdersGateway
  implements
    OnGatewayConnection<OrdersSocket>,
    OnGatewayDisconnect<OrdersSocket>
{
  @WebSocketServer() namespace!: Namespace;
  private readonly logger = new Logger(OrdersGateway.name);

  constructor(
    private readonly wsAuth: WsAuthService,
    private readonly orders: OrdersService,
    private readonly policy: OrderPolicy,
  ) {}

  async handleConnection(client: OrdersSocket): Promise<void> {
    try {
      const header = client.handshake.headers.authorization;
      const headerToken = header?.startsWith('Bearer ')
        ? header.slice(7)
        : undefined;
      const user = await this.wsAuth.authenticate(
        client.handshake.auth?.token ?? headerToken,
      );
      client.data.user = user;
      await client.join(`user:${user.id}`);
      if (
        user.roles.includes('restaurant') &&
        user.restaurantId !== undefined
      ) {
        await client.join(`restaurant:${user.restaurantId}`);
      }
      this.logger.log(`Orders socket connected: ${client.id}`);
    } catch {
      this.logger.warn(`Rejected unauthenticated orders socket: ${client.id}`);
      client.disconnect(true);
    }
  }

  handleDisconnect(client: OrdersSocket): void {
    this.logger.log(`Orders socket disconnected: ${client.id}`);
  }

  @SubscribeMessage('watchOrder')
  async watchOrder(
    @ConnectedSocket() client: OrdersSocket,
    @MessageBody() payload: WatchOrderPayload,
  ): Promise<{ watching: number }> {
    const user = client.data.user;
    const orderId = Number(payload?.orderId);
    if (!user || !Number.isSafeInteger(orderId) || orderId < 1)
      throw new WsException(ORDER_NOT_FOUND);
    try {
      const order = this.orders.findOne(orderId);
      if (!this.policy.can(user, order, 'read'))
        throw new WsException(ORDER_NOT_FOUND);
      await client.join(`order:${order.id}`);
      return { watching: order.id };
    } catch (error) {
      if (error instanceof WsException) throw error;
      throw new WsException(ORDER_NOT_FOUND);
    }
  }

  @OnEvent('dish.updated')
  handleDishUpdated(event: DishUpdatedEvent): void {
    this.namespace.to(`restaurant:${event.restaurantId}`).emit('dish.updated', event);
  }

  @OnEvent('order.status-changed')
  handleStatusChanged(event: OrderStatusChangedEvent): void {
    const update = {
      orderId: event.orderId,
      status: event.status,
    };
    this.namespace
      .to(`order:${event.orderId}`)
      .emit('order.status-changed', update);
    this.namespace
      .to(`restaurant:${event.restaurantId}`)
      .emit('order.status-changed', update);
  }
}
