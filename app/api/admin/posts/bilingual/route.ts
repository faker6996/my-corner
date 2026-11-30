import { requireAdmin } from "@/lib/auth/session";
import { ok, route } from "@/lib/http/handler";
import { readJson } from "@/lib/http/request";
import { postApp } from "@/lib/modules/posts/applications/post_app";
import { bilingualPostInputSchema } from "@/lib/modules/posts/schemas";

export const POST = route(async (req) => {
  const session = await requireAdmin(req);
  const input = await readJson(req, bilingualPostInputSchema);
  return ok(await postApp.saveBilingual(input, session.userId));
});
