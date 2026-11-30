import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";
import { logger } from "@/lib/core/logger";
import { AppError } from "./errors";

/**
 * API response contract:
 *   success → 2xx  { data: T }
 *   failure → 4xx/5xx { error: { code, message, details? } }
 */
export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ data }, init);
}

export function created<T>(data: T) {
  return NextResponse.json({ data }, { status: 201 });
}

export function noContent() {
  return new NextResponse(null, { status: 204 });
}

function errorResponse(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json({ error: { code: error.code, message: error.message, details: error.details } }, { status: error.status });
  }
  if (error instanceof ZodError) {
    const details = error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message }));
    return NextResponse.json({ error: { code: "VALIDATION", message: "Invalid input", details } }, { status: 422 });
  }
  logger.error("api", error instanceof Error ? (error.stack ?? error.message) : error);
  return NextResponse.json({ error: { code: "INTERNAL", message: "Internal server error" } }, { status: 500 });
}

type RouteContext<P> = { params: Promise<P> };

/** Wrap a route handler so thrown AppError / ZodError become typed JSON responses. */
export function route<P = Record<string, string>>(handler: (req: NextRequest, ctx: RouteContext<P>) => Promise<Response>) {
  return async (req: NextRequest, ctx: RouteContext<P>): Promise<Response> => {
    try {
      return await handler(req, ctx);
    } catch (error) {
      return errorResponse(error);
    }
  };
}
