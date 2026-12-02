const DELIVERY_AREAS = ["Bole", "Yeka", "Kirkos", "Arada"];
const formatETB = (amountInSantim) => new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency: "ETB",
}).format(amountInSantim / 100);
function deliveryFee(order) {
    if (order.total > 50000) {
        return 0;
    }
    return order.area === "Bole" ? 4000 : 6000;
}
function statusMessage(status) {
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
            const exhaustiveCheck = status;
            return exhaustiveCheck;
        }
    }
}
function receipt(order) {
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
export { DELIVERY_AREAS, deliveryFee, formatETB, receipt, statusMessage };
