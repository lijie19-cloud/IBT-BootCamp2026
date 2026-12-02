export class OrderNotFoundError extends Error {
  constructor(readonly id: number) {
    super(`Order ${id} was not found.`);
    this.name = "OrderNotFoundError";
  }
}

export class PaymentDeclinedError extends Error {
  constructor(
    readonly phone: string,
    readonly reason: string,
  ) {
    super(`Payment for ${phone} was declined: ${reason}`);
    this.name = "PaymentDeclinedError";
  }
}
