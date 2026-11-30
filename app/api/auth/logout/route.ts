import { clearSessionCookies, REFRESH_COOKIE } from "@/lib/auth/cookies";
import { noContent, route } from "@/lib/http/handler";
import { authApp } from "@/lib/modules/auth/applications/auth_app";

export const POST = route(async (req) => {
  await authApp.logout(req.cookies.get(REFRESH_COOKIE)?.value);
  const res = noContent();
  clearSessionCookies(res);
  return res;
});
