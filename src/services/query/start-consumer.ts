import { channel } from "../infra/index.js";
import { OrderProjection } from "./order-projection.js";

export const startConsumer = async () => {
  console.log("Starting event consumer...");
  const projection = new OrderProjection();
  await channel.assertQueue("order_projection_queue", { durable: true });
  channel.bindQueue("order_projection_queue", "order_events", "");

  channel.consume("order_projection_queue", async (msg) => {
    if (msg) {
      const event = JSON.parse(msg.content.toString());
      console.log("Received event:", event);
      await projection.project(event);
      channel.ack(msg);
    }
  });
};
