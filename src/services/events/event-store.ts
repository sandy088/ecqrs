import { channel, mongoClient } from "../infra/index.js";

export class EventStore {
  collection;
  constructor() {
    this.collection = mongoClient.db("event_sourcing").collection("events");
  }

  async getevents(orderId: string) {
    return await this.collection
      .find({ orderId })
      .sort({ timestamp: 1 })
      .toArray();
  }

  async appendEvents(orderId: string, events: any[]) {
    const timestamp = new Date();
    const eventsToInsert = events.map((event) => ({
      orderId,
      event,
      timestamp,
    }));
    await this.collection.insertMany(eventsToInsert);
  }

  async publishEvents(events: any[]) {
    for (const event of events) {
      const eventBuffer = Buffer.from(JSON.stringify(event));
      channel.publish("order_events", "", eventBuffer);
      console.log("Published event to RabbitMQ:", event);
    }
  }
}
