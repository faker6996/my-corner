import { requireAdmin } from "@/lib/auth/session";
import { created, ok, route } from "@/lib/http/handler";
import { readJson, readQuery } from "@/lib/http/request";
import { postApp } from "@/lib/modules/posts/applications/post_app";
import { adminListQuerySchema, postInputSchema } from "@/lib/modules/posts/schemas";

export const GET = route(async (req) => {
  await requireAdmin(req);
  return ok(await postApp.listForAdmin(readQuery(req, adminListQuerySchema)));
});

export const POST = route(async (req) => {
  const session = await requireAdmin(req);
  const input = await readJson(req, postInputSchema);
  return created(await postApp.create(input, session.userId));
});
