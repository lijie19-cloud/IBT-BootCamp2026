export const DELIVERY_AREAS = ["Bole", "Yeka", "Kirkos", "Arada"] as const;

export type Area = (typeof DELIVERY_AREAS)[number];

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "out-for-delivery"
  | "delivered";

export type Dish = {
  name: string;
  price: number;
};

export type Order = {
  readonly id: number;
  name: string;
  area: Area;
  status: OrderStatus;
  dishes: Dish[];
  teleBirrPhone?: string;
  total: number;
};
