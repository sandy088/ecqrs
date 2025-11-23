import { mongoClient, redisClient } from "../infra/index.js";

export class OrderProjection {
  collection;
  constructor() {
    this.collection = mongoClient
      .db("event_sourcing")
      .collection("order_projections");
  }

  async project(event: any) {
    const { type, data, orderId } = event;

    switch (type) {
      case "OrderCreated":
        await this.collection.insertOne({
          orderId: data.orderId,
          table: data.table,
          status: "pending",
          items: [],
        });
        break;
      case "ItemAdded":
        await this.collection.updateOne(
          { orderId },
          {
            $push: {
              items: { productId: data.productId, quantity: data.quantity },
            },
          }
        );
        break;
      case "ItemRemoved":
        await this.collection.updateOne(
          { orderId },
          { $pull: { items: { productId: data.productId } } }
        );
        break;
      case "OrderConfirmed":
        await this.collection.updateOne(
          { orderId },
          { $set: { status: "confirmed" } }
        );
        break;
      case "OrderCancelled":
        await this.collection.updateOne(
          { orderId },
          { $set: { status: "cancelled" } }
        );
        break;
    }

    // Update cache if Redis is connected
    if (redisClient.status === 'ready') {
      try {
        await redisClient.set(
          `order:${orderId}`,
          JSON.stringify(await this.collection.findOne({ orderId }))
        );
      } catch (err) {
        console.warn('Redis cache update failed for order:', orderId);
      }
    }
  }
}
