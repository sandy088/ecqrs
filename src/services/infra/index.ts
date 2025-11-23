import { MongoClient } from "mongodb";
import { Redis } from "ioredis";
import amqp from "amqplib";

export const mongoClient = new MongoClient(
  process.env.MONGO_URI || "mongodb://localhost:27017"
);
export const redisClient = new Redis({
  retryStrategy: (times) => {
    if (times > 3) {
      console.warn('Redis connection failed after 3 retries. Running without cache.');
      return null; // Stop retrying
    }
    return Math.min(times * 100, 3000);
  },
  maxRetriesPerRequest: 3,
  lazyConnect: true,
});

// Handle Redis errors to prevent crashes
redisClient.on('error', (err) => {
  console.error('Redis error:', err.message);
});

export let channel: amqp.Channel;

export async function initInfra() {
  await mongoClient
    .connect()
    .then(() => {
      console.log("Connected to MongoDB");
    })
    .catch((err) => {
      console.error("Failed to connect to MongoDB", err);
    });

  try {
    await redisClient.connect();
    console.log("Connected to Redis");
  } catch (err: any) {
    console.warn("Failed to connect to Redis. Continuing without cache:", err.message);
  }

  const amqpConnection = await amqp.connect(
    process.env.RABBITMQ_URI || "amqp://localhost"
  );

  channel = await amqpConnection.createChannel();
  console.log("Connected to RabbitMQ");

  await channel.assertExchange("order_events", "fanout", { durable: false });
}
