import Redis from "ioredis";

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";

export const redis = new Redis(redisUrl);

// BullMQ requires maxRetriesPerRequest to be null
export const bullmqRedis = new Redis(redisUrl, {
  maxRetriesPerRequest: null,
});

export const pubsub = {
  publisher: new Redis(redisUrl),
  subscriber: new Redis(redisUrl),
};
