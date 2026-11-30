import { requireAdmin } from "@/lib/auth/session";
import { noContent, route } from "@/lib/http/handler";
import { parseId, readJson } from "@/lib/http/request";
import { contactApp, messageStatusSchema } from "@/lib/modules/contact/contact_module";

type Params = { id: string };

export const PATCH = route<Params>(async (req, { params }) => {
  await requireAdmin(req);
  const { status } = await readJson(req, messageStatusSchema);
  await contactApp.setStatus(parseId((await params).id), status);
  return noContent();
});

export const DELETE = route<Params>(async (req, { params }) => {
  await requireAdmin(req);
  await contactApp.remove(parseId((await params).id));
  return noContent();
});
