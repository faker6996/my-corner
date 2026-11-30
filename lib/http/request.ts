import "server-only";
import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { z, type ZodType } from "zod";
import { env } from "@/lib/core/env";
import { badRequest } from "./errors";

/** Parse and validate a JSON body. */
export async function readJson<T>(req: NextRequest, schema: ZodType<T>): Promise<T> {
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

export function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

/**
 * Anonymous, non-reversible visitor fingerprint (IP + UA + server secret).
 * Used for like de-duplication and moderation without storing raw IPs.
 */
export function visitorHash(req: NextRequest): string {
  const ua = req.headers.get("user-agent") ?? "";
  return createHash("sha256").update(`${clientIp(req)}|${ua}|${env().JWT_SECRET}`).digest("hex");
}
