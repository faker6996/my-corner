import { noContent, route } from "@/lib/http/handler";
import { rateLimit } from "@/lib/http/rate-limit";
import { clientIp, readJson } from "@/lib/http/request";
import { authApp } from "@/lib/modules/auth/applications/auth_app";
import { forgotPasswordSchema } from "@/lib/modules/auth/schemas";

export const POST = route(async (req) => {
  await rateLimit("forgot", clientIp(req), 3, 60 * 60);
  const { email, locale } = await readJson(req, forgotPasswordSchema);
  await authApp.requestPasswordReset(email, locale);
  return noContent();
});
