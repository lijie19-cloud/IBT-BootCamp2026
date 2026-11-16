//  DELIVERY AREAS
const AREAS = ['Bole', 'Kazanchis', 'Piassa', 'Megenagna'] as const;

type Area = (typeof AREAS)[number];

// ORDER STATUS
type OrderStatus =
  'PENDING' | 'PREPARING' | 'ON_THE_WAY' | 'DELIVERED' | 'CANCELLED';

// DISH TYPE
type Dish = {
  name: string;
  priceSantim: number;
};

// ORDER TYPE
type Order = {
  readonly id: number;
  customerName: string;
  area: Area;
  status: OrderStatus;
  dishes: Dish[];
  telebirrPhone?: string;
  totalSantim: number;
};

// DELIVERY FEE
function deliveryFee(order: Order): number {
  if (order.totalSantim >= 50000) {
    return 0;
  }

  if (order.area === 'Bole') {
    return 4000;
  }

  return 6000;
}

// STATUS MESSAGE
function statusMessage(status: OrderStatus): string {
  switch (status) {
    case 'PENDING':
      return 'Waiting for restaurant confirmation';

    case 'PREPARING':
      return 'Your food is being prepared';

    case 'ON_THE_WAY':
      return 'Your rider is on the way';

    case 'DELIVERED':
      return 'Your order has been delivered';

    case 'CANCELLED':
      return 'Your order was cancelled';

    default: {
      const unreachable: never = status;
      return unreachable;
    }
  }
}

// ETB CURRENCY FORMATTER
function formatEtb(santim: number): string {
  return new Intl.NumberFormat('en-ET', {
    style: 'currency',
    currency: 'ETB',
  }).format(santim / 100);
}

// RECEIPT GENERATOR
function receipt(order: Order): string {
  const dishes = order.dishes
    .map((dish) => `${dish.name}: ${formatEtb(dish.priceSantim)}`)
    .join('\n');

  return `
========== ADDIS EATS ==========

Order ID: ${order.id}
Customer: ${order.customerName}
Delivery Area: ${order.area}

DISHES:
${dishes}

Subtotal: ${formatEtb(order.totalSantim)}
Delivery Fee: ${formatEtb(deliveryFee(order))}

Status: ${statusMessage(order.status)}

================================
`;
}

// SAMPLE ORDER
const sampleOrder: Order = {
  id: 4821,
  customerName: 'Almaz Bekele',
  area: 'Bole',
  status: 'PREPARING',
  telebirrPhone: '0912345678',
  dishes: [
    {
      name: 'Doro Wat',
      priceSantim: 32000,
    },
    {
      name: 'Shiro',
      priceSantim: 18000,
    },
  ],
  totalSantim: 50000,
};

// TEST OUTPUT
console.log(receipt(sampleOrder));
