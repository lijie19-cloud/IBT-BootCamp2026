import type { Order } from "./order.types";

export const seedOrders: Order[] = [
  { id: 1001, name: "Mekdes Alemu", area: "Bole", status: "pending", dishes: [{ name: "Doro wot", price: 28500 }, { name: "Injera", price: 3500 }], teleBirrPhone: "+251911234567", total: 32000 },
  { id: 1002, name: "Dawit Bekele", area: "Yeka", status: "confirmed", dishes: [{ name: "Kitfo", price: 42000 }], total: 42000 },
  { id: 1003, name: "Hana Tesfaye", area: "Kirkos", status: "preparing", dishes: [{ name: "Vegetable combo", price: 26000 }, { name: "Shiro", price: 14500 }], teleBirrPhone: "+251922345678", total: 40500 },
  { id: 1004, name: "Sami Girma", area: "Arada", status: "out-for-delivery", dishes: [{ name: "Tibs", price: 56000 }], total: 56000 },
  { id: 1005, name: "Liya Bekele", area: "Bole", status: "delivered", dishes: [{ name: "Shiro", price: 18000 }], total: 18000 },
  { id: 1006, name: "Yonas Kebede", area: "Yeka", status: "confirmed", dishes: [{ name: "Dulet", price: 36000 }], teleBirrPhone: "+251933456789", total: 36000 },
  { id: 1007, name: "Selamawit Tadesse", area: "Kirkos", status: "preparing", dishes: [{ name: "Beyaynetu", price: 31000 }], total: 31000 },
  { id: 1008, name: "Abel Haile", area: "Arada", status: "pending", dishes: [{ name: "Firfir", price: 22000 }], total: 22000 },
  { id: 1009, name: "Mimi Solomon", area: "Bole", status: "confirmed", dishes: [{ name: "Tibs", price: 48000 }], total: 48000 },
  { id: 1010, name: "Dani Getachew", area: "Yeka", status: "delivered", dishes: [{ name: "Kitfo", price: 52000 }], total: 52000 },
  { id: 1011, name: "Rahel Assefa", area: "Kirkos", status: "out-for-delivery", dishes: [{ name: "Doro wot", price: 32000 }], teleBirrPhone: "+251944567890", total: 32000 },
  { id: 1012, name: "Henok Fikru", area: "Arada", status: "preparing", dishes: [{ name: "Pasta", price: 27000 }], total: 27000 },
];
