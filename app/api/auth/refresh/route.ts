import { NextResponse, type NextRequest } from "next/server";
import { clearSessionCookies, REFRESH_COOKIE, setSessionCookies } from "@/lib/auth/cookies";
import { safeNextPath } from "@/lib/auth/redirect";
import { AppError, unauthorized } from "@/lib/http/errors";
import { ok, route } from "@/lib/http/handler";
import { authApp } from "@/lib/modules/auth/applications/auth_app";
import { env } from "@/lib/core/env";

/** XHR refresh used by the admin client when an API call returns 401. */
export const POST = route(async (req) => {
  const token = req.cookies.get(REFRESH_COOKIE)?.value;
  if (!token) throw unauthorized("Session expired");
  try {
    const session = await authApp.refresh(token);
    const res = ok({ user: session.user });
    setSessionCookies(res, session);
    return res;
  } catch (error) {
    if (!(error instanceof AppError)) throw error;
    const res = NextResponse.json({ error: { code: error.code, message: error.message } }, { status: error.status });
    // ROTATED: another tab just renewed the session; clearing here would delete its new cookies.
    if (error.code !== "ROTATED") clearSessionCookies(res);
    return res;
  }
});

/**
 * Navigation refresh used by admin pages: renew, then go back to `next`, or to the login page.
 * Redirects are built from SITE_URL: behind proxies req.url is the container's own address (0.0.0.0:3000).
 */
export async function GET(req: NextRequest) {
  const origin = env().SITE_URL;
  const locale = req.nextUrl.searchParams.get("locale") === "en" ? "en" : "vi";
  const next = safeNextPath(req.nextUrl.searchParams.get("next"), `/${locale}/admin`);
  const token = req.cookies.get(REFRESH_COOKIE)?.value;

  let rotated = false;
  if (token) {
    try {
      const session = await authApp.refresh(token);
      const res = NextResponse.redirect(new URL(next, origin));
      setSessionCookies(res, session);
      return res;
    } catch (error) {
      rotated = error instanceof AppError && error.code === "ROTATED";
    }
  }
  const login = new URL(`/${locale}/login`, origin);
  login.searchParams.set("next", next);
  const res = NextResponse.redirect(login);
  // After a sibling tab's rotation the jar may already hold a fresh session: keep it, and let the
  // login page forward to `next` when it finds one.
  if (!rotated) clearSessionCookies(res);
  return res;
}
