import type { UserRole } from './user.types.js';

export const AUTHZ_USER_IDS = {
  customerOne: 'seed-customer-one',
  customerTwo: 'seed-customer-two',
  courier: 'seed-courier',
  restaurant: 'seed-restaurant',
  staff: 'seed-staff',
} as const;

export const AUTHZ_SEED_USERS: Array<{
  id: string;
  email: string;
  password: string;
  roles: UserRole[];
  restaurantId?: number;
}> = [
  { id: AUTHZ_USER_IDS.customerOne, email: 'customer.one@example.test', password: 'CustomerOne-D62-Test!', roles: ['customer'] },
  { id: AUTHZ_USER_IDS.customerTwo, email: 'customer.two@example.test', password: 'CustomerTwo-D62-Test!', roles: ['customer'] },
  { id: AUTHZ_USER_IDS.courier, email: 'courier@example.test', password: 'Courier-D62-Test!', roles: ['courier'] },
  { id: AUTHZ_USER_IDS.restaurant, email: 'restaurant@example.test', password: 'Restaurant-D62-Test!', roles: ['restaurant'], restaurantId: 1 },
  { id: 'seed-restaurant-two', email: 'restaurant.two@example.test', password: 'RestaurantTwo-D73-Test!', roles: ['restaurant'], restaurantId: 2 },
  { id: AUTHZ_USER_IDS.staff, email: 'staff@example.test', password: 'Staff-D62-Test!', roles: ['staff'] },
];

