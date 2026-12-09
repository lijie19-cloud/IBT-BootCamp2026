import { OrderPolicy } from './order.policy.js';
import { AUTHZ_USER_IDS } from '../auth/users.seed.js';
import type { SafeUser } from '../auth/user.types.js';
import type { Order } from './order.types.js';

const policy = new OrderPolicy();
const staff: SafeUser = { id: AUTHZ_USER_IDS.staff, email: 'staff@example.test', roles: ['staff'] };
const customer: SafeUser = { id: AUTHZ_USER_IDS.customerOne, email: 'customer.one@example.test', roles: ['customer'] };
const otherCustomer: SafeUser = { id: AUTHZ_USER_IDS.customerTwo, email: 'customer.two@example.test', roles: ['customer'] };
const courier: SafeUser = { id: AUTHZ_USER_IDS.courier, email: 'courier@example.test', roles: ['courier'] };
const restaurant: SafeUser = { id: AUTHZ_USER_IDS.restaurant, email: 'restaurant@example.test', roles: ['restaurant'], restaurantId: 1 };

const order = (overrides: Partial<Order> = {}): Order => ({
  id: 1,
  restaurantId: 1,
  customerId: customer.id,
  courierId: courier.id,
  customerName: 'Abel',
  area: 'Bole',
  status: 'PENDING',
  totalSantim: 42000,
  ...overrides,
});

describe('OrderPolicy', () => {
  it('lets staff bypass each order policy action', () => {
    expect(policy.can(staff, order({ customerId: otherCustomer.id }), 'read')).toBe(true);
    expect(policy.can(staff, order({ status: 'DELIVERED' }), 'cancel')).toBe(true);
    expect(policy.can(staff, order({ status: 'PENDING' }), 'updateStatus', 'CONFIRMED')).toBe(true);
  });

  it('lets a customer read their own order and refuses a stranger order', () => {
    expect(policy.can(customer, order(), 'read')).toBe(true);
    expect(policy.can(customer, order({ customerId: otherCustomer.id }), 'read')).toBe(false);
  });

  it('lets a customer cancel their own pending order', () => {
    expect(policy.can(customer, order(), 'cancel')).toBe(true);
  });

  it('refuses a customer cancelling an order outside PENDING', () => {
    expect(policy.can(customer, order({ status: 'CONFIRMED' }), 'cancel')).toBe(false);
  });

  it('refuses a courier updating an order assigned to another courier', () => {
    expect(policy.can(courier, order({ courierId: 'another-courier', status: 'ON_THE_WAY' }), 'updateStatus', 'DELIVERED')).toBe(false);
  });

  it('allows only an assigned courier to move ON_THE_WAY to DELIVERED', () => {
    expect(policy.can(courier, order({ status: 'ON_THE_WAY' }), 'updateStatus', 'DELIVERED')).toBe(true);
    expect(policy.can(courier, order(), 'updateStatus', 'DELIVERED')).toBe(false);
    expect(policy.can(courier, order({ status: 'ON_THE_WAY' }), 'updateStatus', 'PREPARING')).toBe(false);
    expect(policy.can(restaurant, order(), 'read')).toBe(false);
  });
});
