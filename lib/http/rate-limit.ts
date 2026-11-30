import "server-only";
import { redis } from "@/lib/core/redis";
import { rateLimited } from "./errors";

const memory = new Map<string, { count: number; resetAt: number }>();

async function hit(key: string, windowSeconds: number): Promise<number> {
  const client = redis();
  if (client && client.status === "ready") {
    try {
      // One round trip, and the TTL is set even if the process dies right after INCR
      // (two separate calls could leave a counter without expiry: a permanent block).
      const results = await client.multi().incr(`rl:${key}`).expire(`rl:${key}`, windowSeconds, "NX").exec();
      const count = results?.[0]?.[1];
      if (typeof count === "number") return count;
    } catch {
      // fall through to in-memory limiter
    }
  }
  const now = Date.now();
  const entry = memory.get(key);
  if (!entry || entry.resetAt <= now) {
    memory.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return 1;
  }
  entry.count += 1;
  return entry.count;
}

/**
 * Fixed-window limiter. Uses shared Redis when available, otherwise per-process memory.
 * Throws 429 when `limit` is exceeded within `windowSeconds`.
 */
export async function rateLimit(bucket: string, identity: string, limit: number, windowSeconds: number): Promise<void> {
  const count = await hit(`${bucket}:${identity}`, windowSeconds);
  if (count > limit) throw rateLimited();
}
