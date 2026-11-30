import { setSessionCookies } from "@/lib/auth/cookies";
import { ok, route } from "@/lib/http/handler";
import { rateLimit } from "@/lib/http/rate-limit";
import { clientIp, readJson } from "@/lib/http/request";
import { authApp } from "@/lib/modules/auth/applications/auth_app";
import { loginSchema } from "@/lib/modules/auth/schemas";

export const POST = route(async (req) => {
  await rateLimit("login", clientIp(req), 5, 15 * 60);
  const { email, password } = await readJson(req, loginSchema);
  const session = await authApp.login(email, password);
  const res = ok({ user: session.user });
  setSessionCookies(res, session);
  return res;
});
