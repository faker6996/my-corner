import { noContent, route } from "@/lib/http/handler";
import { rateLimit } from "@/lib/http/rate-limit";
import { clientIp, readJson } from "@/lib/http/request";
import { authApp } from "@/lib/modules/auth/applications/auth_app";
import { resetPasswordSchema } from "@/lib/modules/auth/schemas";

export const POST = route(async (req) => {
  await rateLimit("reset", clientIp(req), 10, 60 * 60);
  const { token, password } = await readJson(req, resetPasswordSchema);
  await authApp.resetPassword(token, password);
  return noContent();
});
