import { Order } from './order.types.js';

export const ORDERS: Order[] = [
  { id: 1, restaurantId: 1, customerName: 'Abel', area: 'Bole', status: 'PENDING', totalSantim: 42000 },
  { id: 2, restaurantId: 2, customerName: 'Hana', area: 'Kazanchis', status: 'CONFIRMED', totalSantim: 56000 },
  { id: 3, restaurantId: 3, customerName: 'Dawit', area: 'Piassa', status: 'PREPARING', totalSantim: 38500 },
  { id: 4, restaurantId: 4, customerName: 'Mimi', area: 'Megenagna', status: 'READY', totalSantim: 61000 },
  { id: 5, restaurantId: 1, customerName: 'Sami', area: 'Bole', status: 'DELIVERED', totalSantim: 27500 },
  { id: 6, restaurantId: 2, customerName: 'Liya', area: 'Kazanchis', status: 'PENDING', totalSantim: 49000 },
  { id: 7, restaurantId: 3, customerName: 'Bereket', area: 'Piassa', status: 'CONFIRMED', totalSantim: 33500 },
  { id: 8, restaurantId: 4, customerName: 'Rahel', area: 'Megenagna', status: 'PREPARING', totalSantim: 72000 },
  { id: 9, restaurantId: 1, customerName: 'Mekdes', area: 'Bole', status: 'READY', totalSantim: 51000 },
  { id: 10, restaurantId: 2, customerName: 'Yonas', area: 'Kazanchis', status: 'DELIVERED', totalSantim: 46000 },
  { id: 11, restaurantId: 3, customerName: 'Selam', area: 'Piassa', status: 'PENDING', totalSantim: 39000 },
  { id: 12, restaurantId: 4, customerName: 'Eden', area: 'Megenagna', status: 'CONFIRMED', totalSantim: 58000 },
  { id: 13, restaurantId: 1, customerName: 'Nati', area: 'Bole', status: 'PREPARING', totalSantim: 44500 },
  { id: 14, restaurantId: 2, customerName: 'Aster', area: 'Kazanchis', status: 'PENDING', totalSantim: 63000 },
];
