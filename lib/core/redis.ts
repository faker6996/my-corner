import "server-only";
import Redis from "ioredis";
import { env } from "./env";
import { logger } from "./logger";

declare global {
  var __redis: Redis | null | undefined;
}

/**
 * Shared Redis client, or null when REDIS_URL is not configured.
 * All keys are namespaced with REDIS_PREFIX because the server is shared.
 */
export function redis(): Redis | null {
  if (globalThis.__redis !== undefined) return globalThis.__redis;
  const { REDIS_URL, REDIS_PREFIX } = env();
  if (!REDIS_URL) {
    globalThis.__redis = null;
    return null;
  }
  const client = new Redis(REDIS_URL, {
    keyPrefix: REDIS_PREFIX,
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    connectTimeout: 2000,
    enableOfflineQueue: false,
  });
  client.on("error", (err) => logger.warn("redis", err.message));
  client.connect().catch(() => undefined);
  globalThis.__redis = client;
  return client;
}

/** Read JSON from Redis; never throws. */
export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const raw = await redis()?.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

/** Write JSON to Redis with a TTL in seconds; never throws. */
export async function cacheSet(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  try {
    await redis()?.set(key, JSON.stringify(value), "EX", ttlSeconds);
  } catch {
    // cache is best-effort
  }
}
