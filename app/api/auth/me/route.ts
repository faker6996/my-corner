import { requireAdmin } from "@/lib/auth/session";
import { ok, route } from "@/lib/http/handler";
import { authApp } from "@/lib/modules/auth/applications/auth_app";

export const GET = route(async (req) => {
  const session = await requireAdmin(req);
  return ok(await authApp.me(session.userId));
});
