import { DISHES } from '../dishes/dishes.seed.js';
import { AUTHZ_USER_IDS } from '../auth/users.seed.js';
import type { Order } from './order.types.js';

const { customerOne, customerTwo, courier } = AUTHZ_USER_IDS;

const orderFixtures: Order[] = [
  { id: 1, restaurantId: 1, customerId: customerOne, courierId: null, customerName: 'Abel', area: 'Bole', status: 'PENDING', totalSantim: 42000 },
  { id: 2, restaurantId: 2, customerId: customerTwo, courierId: null, customerName: 'Hana', area: 'Kazanchis', status: 'CONFIRMED', totalSantim: 56000 },
  { id: 3, restaurantId: 1, customerId: customerOne, courierId: courier, customerName: 'Abel', area: 'Bole', status: 'ON_THE_WAY', totalSantim: 38500 },
  { id: 4, restaurantId: 4, customerId: customerTwo, courierId: courier, customerName: 'Mimi', area: 'Megenagna', status: 'READY', totalSantim: 61000 },
  { id: 5, restaurantId: 1, customerId: customerOne, courierId: null, customerName: 'Sami', area: 'Bole', status: 'DELIVERED', totalSantim: 27500 },
  { id: 6, restaurantId: 2, customerId: customerTwo, courierId: null, customerName: 'Liya', area: 'Kazanchis', status: 'PENDING', totalSantim: 49000 },
  { id: 7, restaurantId: 3, customerId: customerOne, courierId: courier, customerName: 'Bereket', area: 'Piassa', status: 'CONFIRMED', totalSantim: 33500 },
  { id: 8, restaurantId: 2, customerId: customerTwo, courierId: courier, customerName: 'Rahel', area: 'Kazanchis', status: 'ON_THE_WAY', totalSantim: 72000 },
  { id: 9, restaurantId: 1, customerId: customerOne, courierId: null, customerName: 'Mekdes', area: 'Bole', status: 'READY', totalSantim: 51000 },
  { id: 10, restaurantId: 2, customerId: customerTwo, courierId: null, customerName: 'Yonas', area: 'Kazanchis', status: 'DELIVERED', totalSantim: 46000 },
  { id: 11, restaurantId: 3, customerId: customerOne, courierId: null, customerName: 'Selam', area: 'Piassa', status: 'PENDING', totalSantim: 39000 },
  { id: 12, restaurantId: 4, customerId: customerTwo, courierId: null, customerName: 'Eden', area: 'Megenagna', status: 'CONFIRMED', totalSantim: 58000 },
  { id: 13, restaurantId: 1, customerId: customerOne, courierId: null, customerName: 'Nati', area: 'Bole', status: 'PREPARING', totalSantim: 44500 },
  { id: 14, restaurantId: 2, customerId: customerTwo, courierId: null, customerName: 'Aster', area: 'Kazanchis', status: 'PENDING', totalSantim: 63000 },
  { id: 15, restaurantId: 1, customerId: customerTwo, courierId: null, customerName: 'Dawit', area: 'Bole', status: 'CANCELLED', totalSantim: 24000 },
];

// Seeded totals represent historical prices captured when each order was placed.
export const ORDERS: Order[] = orderFixtures.map((order) => {
  const dish = DISHES.find((item) => item.restaurantId === order.restaurantId);
  if (!dish) throw new Error('Seed order restaurant has no menu');
  return { ...order, lines: [{ dishId: dish.id, name: dish.name, quantity: 1, unitPriceSantim: order.totalSantim }] };
});
