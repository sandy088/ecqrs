import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { initInfra, mongoClient, redisClient } from "./services/infra/index.js";
import { EventStore } from "./services/events/event-store.js";
import { OrderCommanderHandler } from "./services/commander/order-commander-handler.js";

const app = new Hono();

app.get("/", (c) => {
  return c.text("Hello Hono!");
});

async function init() {
  await initInfra();
}

await init();

const eventStore = new EventStore();
const commandHandler = new OrderCommanderHandler(eventStore);

app.post("/commands", async (c) => {
  const command = await c.req.json();
  console.log("Commdand rtecieved", command)
  const events = await commandHandler.handle(command);
  return c.json({ events });
});

app.get("/orders/:orderId/events", async (c) => {
  const { orderId } = c.req.param();

  // Try cache if Redis is connected
  if (redisClient.status === 'ready') {
    try {
      const cached = await redisClient.get(`order_events:${orderId}`);
      if (cached) {
        return c.json({ events: JSON.parse(cached), source: "cache" });
      }
    } catch (err) {
      console.warn('Redis get failed, falling back to DB');
    }
  }

  const order = await mongoClient
    .db("event_sourcing")
    .collection("events")
    .find({ orderId })
    .sort({ timestamp: 1 })
    .toArray();
  
  // Try to cache if Redis is connected
  if (order && redisClient.status === 'ready') {
    try {
      await redisClient.set(`order_events:${orderId}`, JSON.stringify(order));
    } catch (err) {
      console.warn('Redis set failed, but query succeeded');
    }
  }

  return c.json({ events: order, source: "db" });
});

serve(
  {
    fetch: app.fetch,
    port: 3000,
  },
  (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);
  }
);
