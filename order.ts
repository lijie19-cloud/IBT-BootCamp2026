const DELIVERY_AREAS = ["Bole", "Yeka", "Kirkos", "Arada"] as const;

type Area = (typeof DELIVERY_AREAS)[number];

type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "out-for-delivery"
  | "delivered";

type Dish = {
  name: string;
  price: number; // Santim
};

type Order = {
  readonly id: string;
  customerName: string;
  area: Area;
  status: OrderStatus;
  dishes: Dish[];
  teleBirrPhone?: string;
  total: number; // Santim
};

const formatETB = (amountInSantim: number): string =>
  new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency: "ETB",
  }).format(amountInSantim / 100);

function deliveryFee(order: Order): number {
  if (order.total > 50_000) {
    return 0;
  }

  return order.area === "Bole" ? 4_000 : 6_000;
}

function statusMessage(status: OrderStatus): string {
  switch (status) {
    case "pending":
      return "Your order is awaiting confirmation.";
    case "confirmed":
      return "Your order has been confirmed.";
    case "preparing":
      return "Your order is being prepared.";
    case "out-for-delivery":
      return "Your order is on its way.";
    case "delivered":
      return "Your order has been delivered. Enjoy!";
    default: {
      const exhaustiveCheck: never = status;
      return exhaustiveCheck;
    }
  }
}

function receipt(order: Order): string {
  const fee = deliveryFee(order);

  return `Order ${order.id}
Customer: ${order.customerName}
Area: ${order.area}
Status: ${statusMessage(order.status)}
Dishes:
${order.dishes.map((dish) => `  ${dish.name}: ${formatETB(dish.price)}`).join("\n")}
Subtotal: ${formatETB(order.total)}
Delivery: ${formatETB(fee)}
Total: ${formatETB(order.total + fee)}`;
}

export type { Area, Dish, Order, OrderStatus };
export { DELIVERY_AREAS, deliveryFee, formatETB, receipt, statusMessage };
