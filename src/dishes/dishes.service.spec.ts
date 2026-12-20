import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { DishesService } from './dishes.service.js';
import { DishNotFoundError } from './dish.errors.js';

describe('dish editing', () => {
  it('does not save a dish belonging to another restaurant', () => {
    const save = vi.fn();
    const service = new DishesService({
      byId: () => ({ id: 4, restaurantId: 2, name: 'Tibs', priceSantim: 55000 }),
      save,
    } as never, {} as never);
    expect(() => service.update(4, { name: 'Changed' }, {
      id: 'owner', email: 'owner@example.test', roles: ['restaurant'], restaurantId: 1,
    })).toThrow(DishNotFoundError);
    expect(save).not.toHaveBeenCalled();
  });
});
