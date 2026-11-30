import { requireAdmin } from "@/lib/auth/session";
import { noContent, ok, route } from "@/lib/http/handler";
import { parseId, readJson } from "@/lib/http/request";
import { postApp } from "@/lib/modules/posts/applications/post_app";
import { postInputSchema } from "@/lib/modules/posts/schemas";

type Params = { id: string };

export const GET = route<Params>(async (req, { params }) => {
  await requireAdmin(req);
  return ok(await postApp.getForAdmin(parseId((await params).id)));
});

export const PUT = route<Params>(async (req, { params }) => {
  await requireAdmin(req);
  const id = parseId((await params).id);
  return ok(await postApp.update(id, await readJson(req, postInputSchema)));
});

export const DELETE = route<Params>(async (req, { params }) => {
  await requireAdmin(req);
  await postApp.remove(parseId((await params).id));
  return noContent();
});
