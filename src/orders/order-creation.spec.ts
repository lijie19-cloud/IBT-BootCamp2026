import { describe, expect, it, vi } from 'vitest';
import { OrdersService } from './orders.service.js';
import { DishNotOnRestaurantMenuError } from './orders.errors.js';
import type { CreateOrderDto } from './dto/create-order.dto.js';

function fixture() {
  const dish = { id: 4, name: 'Doro Wat', restaurantId: 1, priceSantim: 45000 };
  const saved = vi.fn((order) => order);
  const service = new OrdersService(
    { all: () => [], save: saved } as never,
    { byId: () => ({ id: 1, isOpen: true }) } as never,
    { byId: () => dish } as never,
    { info: vi.fn(), error: vi.fn() } as never,
    { orderPlaced: vi.fn().mockResolvedValue(undefined) } as never,
    { emit: vi.fn() } as never,
  );
  const dto = { restaurantId: 1, customerName: 'Abel', area: 'Bole',
    teleBirrNumber: '0911223344', lines: [{ dishId: 4, quantity: 2 }] } as CreateOrderDto;
  return { service, dish, saved, dto };
}

describe('order creation', () => {
  it('persists the unit price and total from the current menu', async () => {
    const { service, dish, dto } = fixture();
    const order = await service.create(dto, 'customer');
    dish.priceSantim = 100;
    expect(order.lines?.[0]?.unitPriceSantim).toBe(45000);
    expect(order.totalSantim).toBe(90000);
  });

  it('rejects a dish from another restaurant before saving', async () => {
    const { service, dish, saved, dto } = fixture();
    dish.restaurantId = 2;
    await expect(service.create(dto, 'customer')).rejects.toBeInstanceOf(DishNotOnRestaurantMenuError);
    expect(saved).not.toHaveBeenCalled();
  });
});
