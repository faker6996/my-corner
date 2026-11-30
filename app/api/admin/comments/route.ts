import { requireAdmin } from "@/lib/auth/session";
import { ok, route } from "@/lib/http/handler";
import { readQuery } from "@/lib/http/request";
import { engagementApp } from "@/lib/modules/engagement/applications/engagement_app";
import { adminCommentsQuerySchema } from "@/lib/modules/engagement/schemas";

export const GET = route(async (req) => {
  await requireAdmin(req);
  return ok(await engagementApp.adminComments(readQuery(req, adminCommentsQuerySchema)));
});
