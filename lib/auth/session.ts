import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { unauthorized } from "@/lib/http/errors";
import { ACCESS_COOKIE } from "./cookies";
import { verifyAccessToken, type AccessClaims } from "./tokens";

export interface Session {
  userId: number;
  name: string;
}

const toSession = (claims: AccessClaims | null): Session | null => (claims ? { userId: Number(claims.sub), name: claims.name } : null);

/** Session for Server Components; null when signed out or the access token expired. */
export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  return token ? toSession(await verifyAccessToken(token)) : null;
}

/**
 * Guard for admin pages. An expired access token is renewed by bouncing through
 * the refresh endpoint, which redirects back or to the login page.
 */
export async function requireAdminPage(locale: string, currentPath: string): Promise<Session> {
  const session = await getSession();
  if (!session) redirect(`/api/auth/refresh?next=${encodeURIComponent(currentPath)}&locale=${locale}`);
  return session;
}

/** Guard for admin API routes. */
export async function requireAdmin(req: NextRequest): Promise<Session> {
  const token = req.cookies.get(ACCESS_COOKIE)?.value;
  const session = token ? toSession(await verifyAccessToken(token)) : null;
  if (!session) throw unauthorized();
  return session;
}
