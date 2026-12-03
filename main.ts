import {
  InMemoryOrderRepository,
  OrderService,
  type Order,
} from "./src/orders";

const orders: Order[] = [
  {
    id: 1001,
    name: "Mekdes Alemu",
    area: "Bole",
    status: "pending",
    dishes: [
      { name: "Doro wot", price: 28_500 },
      { name: "Injera", price: 3_500 },
    ],
    teleBirrPhone: "+251911234567",
    total: 32_000,
  },
  {
    id: 1002,
    name: "Dawit Bekele",
    area: "Yeka",
    status: "confirmed",
    dishes: [{ name: "Kitfo", price: 42_000 }],
    total: 42_000,
  },
  {
    id: 1003,
    name: "Hana Tesfaye",
    area: "Kirkos",
    status: "preparing",
    dishes: [
      { name: "Vegetable combo", price: 26_000 },
      { name: "Shiro", price: 14_500 },
    ],
    teleBirrPhone: "+251922345678",
    total: 40_500,
  },
  {
    id: 1004,
    name: "Sami Girma",
    area: "Arada",
    status: "out-for-delivery",
    dishes: [{ name: "Tibs", price: 56_000 }],
    total: 56_000,
  },
];

const ordersService = new OrderService(new InMemoryOrderRepository(orders));

const names: string[] = ordersService.summarise("name");
const fees = ordersService.feesByArea();

console.log(names, fees, ordersService.find(1001));
