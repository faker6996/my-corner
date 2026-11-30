import { requireAdmin } from "@/lib/auth/session";
import { ok, route } from "@/lib/http/handler";
import { readQuery } from "@/lib/http/request";
import { contactApp, messagesQuerySchema } from "@/lib/modules/contact/contact_module";

export const GET = route(async (req) => {
  await requireAdmin(req);
  return ok(await contactApp.list(readQuery(req, messagesQuerySchema)));
});
