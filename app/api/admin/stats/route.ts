import { requireAdmin } from "@/lib/auth/session";
import { ok, route } from "@/lib/http/handler";
import { statsApp } from "@/lib/modules/stats/stats_module";

export const GET = route(async (req) => {
  await requireAdmin(req);
  return ok(await statsApp.dashboard());
});
