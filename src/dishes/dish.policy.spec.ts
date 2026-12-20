import { describe, expect, it } from 'vitest';
import { DishPolicy } from './dish.policy.js';
import type { SafeUser } from '../auth/user.types.js';
import type { UserRole } from '../auth/user.types.js';

const policy = new DishPolicy();
const dish = { id: 4, name: 'Doro Wat', priceSantim: 45000, restaurantId: 1 };
const user = (roles: UserRole[], restaurantId?: number): SafeUser => ({
  id: 'user', email: 'user@example.test', roles,
  ...(restaurantId === undefined ? {} : { restaurantId }),
});

describe('DishPolicy', () => {
  it.each([
    ['owner', user(['restaurant'], 1), true],
    ['other restaurant', user(['restaurant'], 2), false],
    ['missing restaurant', user(['restaurant']), false],
    ['customer', user(['customer'], 1), false],
    ['staff', user(['staff'], 1), false],
    ['courier', user(['courier'], 1), false],
    ['no roles', user([], 1), false],
    ['multiple roles with ownership', user(['customer', 'restaurant'], 1), true],
    ['multiple roles without ownership', user(['staff', 'restaurant'], 2), false],
    ['staff without ownership', user(['staff']), false],
    ['customer without ownership', user(['customer']), false],
    ['courier without ownership', user(['courier']), false],
  ])('%s', (_name, actor, allowed) => {
    expect(policy.canUpdate(actor, dish)).toBe(allowed);
  });
});
