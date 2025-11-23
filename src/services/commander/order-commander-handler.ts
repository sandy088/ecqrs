import type { EventStore } from "../events/event-store.js";
import { OrderAggregate } from "./order-agrregate.js";

export class OrderCommanderHandler {
  eventStore;
  constructor(eventStore: EventStore) {
    this.eventStore = eventStore;
  }

  async handle(command: any) {
    const history = await this.eventStore.getevents(command.orderId);
    const aggregate = OrderAggregate.rehydrate(history);

    switch (command.type) {
      case "PlaceOrder":
        aggregate.placeOrder(command.orderId, command.table);
        break;
      case "AddItem":
        aggregate.addItem(command.item, command.quantity);
        break;
      case "RemoveItem":
        aggregate.removeItem(command.item);
        break;
      case "ConfirmOrder":
        aggregate.confirmOrder();
        break;
      case "CancelOrder":
        aggregate.cancelOrder();
        break;
    }

    await this.eventStore.appendEvents(command.orderId, aggregate.events);
    await this.eventStore.publishEvents(aggregate.events);

    return aggregate.events;
  }
}
