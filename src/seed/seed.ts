import { InMemoryUserRepository } from '../auth/users.repository.js';
import { AUTHZ_SEED_USERS } from '../auth/users.seed.js';
import { ORDERS } from '../orders/orders.seed.js';
import { ORDER_STATUSES } from '../orders/order.types.js';
import { InMemoryOrderRepository } from '../orders/orders.repository.js';
import { appConfig } from '../config/configuration.js';

if (appConfig.isProduction) throw new Error('The in-memory capstone seed is for development and test only');

const users = new InMemoryUserRepository();
await users.seedFixtures();
await users.seedFixtures();

const seededUsers = await Promise.all(AUTHZ_SEED_USERS.map((user) => users.findByEmail(user.email)));
if (seededUsers.some((user) => !user) || new Set(seededUsers.map((user) => user!.email)).size !== AUTHZ_SEED_USERS.length) {
  throw new Error('Seed did not produce every unique user fixture');
}
if (new Set(seededUsers.flatMap((user) => user!.roles)).size !== 4) {
  throw new Error('Seed must include all four application roles');
}
if (seededUsers.filter((user) => user!.roles.includes('customer')).length !== 2) {
  throw new Error('Seed must include two customers for ownership demonstrations');
}
const orders = new InMemoryOrderRepository();
const statuses = new Set(orders.all().map((order) => order.status));
if (ORDER_STATUSES.some((status) => !statuses.has(status))) {
  throw new Error('Seed must include an order in every status');
}
if (orders.all().length !== ORDERS.length) throw new Error('Seed order count is inconsistent');

console.info(`Seed verified: ${seededUsers.length} users, ${orders.all().length} orders, all statuses; repeated safely.`);
