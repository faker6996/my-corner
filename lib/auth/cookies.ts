import "server-only";
import type { NextResponse } from "next/server";
import { isProd } from "@/lib/core/env";
import { ACCESS_TOKEN_TTL_SECONDS, REFRESH_TOKEN_TTL_SECONDS } from "./tokens";

export const ACCESS_COOKIE = "mc_at";
export const REFRESH_COOKIE = "mc_rt";
/** Refresh cookie is only ever sent to the auth endpoints. */
const REFRESH_PATH = "/api/auth";

const base = () => ({ httpOnly: true, secure: isProd(), sameSite: "lax" as const });

export function setSessionCookies(res: NextResponse, tokens: { accessToken: string; refreshToken: string }) {
  res.cookies.set(ACCESS_COOKIE, tokens.accessToken, { ...base(), path: "/", maxAge: ACCESS_TOKEN_TTL_SECONDS });
  res.cookies.set(REFRESH_COOKIE, tokens.refreshToken, { ...base(), path: REFRESH_PATH, maxAge: REFRESH_TOKEN_TTL_SECONDS });
}

export function clearSessionCookies(res: NextResponse) {
  res.cookies.set(ACCESS_COOKIE, "", { ...base(), path: "/", maxAge: 0 });
  res.cookies.set(REFRESH_COOKIE, "", { ...base(), path: REFRESH_PATH, maxAge: 0 });
}
