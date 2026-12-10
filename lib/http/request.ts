import "server-only";
import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { z, type ZodType } from "zod";
import { env } from "@/lib/core/env";
import { badRequest } from "./errors";

/**
 * Parse and validate a JSON body.
 * The Content-Type check is a CSRF guard: a cross-site HTML form cannot send application/json,
 * but with enctype="text/plain" it can send a body that is still valid JSON.
 */
export async function readJson<T>(req: NextRequest, schema: ZodType<T>): Promise<T> {
  const type = req.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/json") throw badRequest("Content-Type must be application/json");
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw badRequest("Body must be valid JSON");
  }
  return schema.parse(body);
}

/** Parse and validate query string parameters. */
export function readQuery<T>(req: NextRequest, schema: ZodType<T>): T {
  return schema.parse(Object.fromEntries(req.nextUrl.searchParams));
}

const idSchema = z.coerce.number().int().positive();

/** Parse a numeric route param, throwing 400 when invalid. */
export function parseId(value: string): number {
  const parsed = idSchema.safeParse(value);
  if (!parsed.success) throw badRequest("Invalid id");
  return parsed.data;
}

/**
 * Client IP behind TRUSTED_PROXY_HOPS reverse proxies.
 * X-Forwarded-For is "client-supplied…, client, proxy1, …": only the entries our own proxies
 * appended can be trusted, so count from the right. The left-most entry is attacker-controlled.
 */
export function clientIp(req: NextRequest): string {
  const hops = env().TRUSTED_PROXY_HOPS;
  const forwarded = (req.headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (hops > 0 && forwarded.length > 0) return forwarded[Math.max(0, forwarded.length - hops)];
  return req.headers.get("x-real-ip") || "unknown";
}

/**
 * Anonymous, non-reversible visitor fingerprint (IP + UA + server secret).
 * Used for like de-duplication and moderation without storing raw IPs.
 */
export function visitorHash(req: NextRequest): string {
  const ua = req.headers.get("user-agent") ?? "";
  return createHash("sha256").update(`${clientIp(req)}|${ua}|${env().JWT_SECRET}`).digest("hex");
}
