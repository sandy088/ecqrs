export class OrderAggregate {
  events: any[];
  status: string;
  items: { productId: string; quantity: number }[];
  orderId?: string;
  table?: number;

  constructor() {
    this.items = [];
    this.status = "pending";
    this.events = [];
  }

  static rehydrate(events: any[]) {
    const aggregate = new OrderAggregate();
    for (const { event } of events) {
      aggregate.apply(event);
    }
    return aggregate;
  }

  apply(event: any) {
    const { type, data } = event;

    if (type === "OrderCreated") {
      this.orderId = data.orderId;
      this.table = data.table;
    }
    if (type === "ItemAdded") {
      this.items.push({ productId: data.productId, quantity: data.quantity });
    }

    if (type === "ItemRemoved") {
      this.items = this.items.filter(
        (item) => item.productId !== data.productId
      );
    }

    if (type === "OrderConfirmed") {
      this.status = "confirmed";
    }
    if (type === "OrderCancelled") {
      this.status = "cancelled";
    }
  }

  placeOrder(orderId: string, table: number) {
    const event = {
      type: "OrderCreated",
      data: { orderId, table },
    };
    this.events.push(event);
  }

  addItem(productId: string, quantity: number) {
    const event = {
      type: "ItemAdded",
      data: { productId, quantity },
    };

    this.events.push(event);
  }

  removeItem(productId: string) {
    const event = {
      type: "ItemRemoved",
      data: { productId },
    };
    this.events.push(event);
  }

  confirmOrder() {
    const event = {
      type: "OrderConfirmed",
      data: {},
    };
    this.events.push(event);
  }

  cancelOrder() {
    const event = {
      type: "OrderCancelled",
      data: {},
    };
    this.events.push(event);
  }
}
