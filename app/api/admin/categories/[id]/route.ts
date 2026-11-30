import { requireAdmin } from "@/lib/auth/session";
import { noContent, route } from "@/lib/http/handler";
import { parseId, readJson } from "@/lib/http/request";
import { taxonomyApp } from "@/lib/modules/taxonomy/applications/taxonomy_app";
import { categoryInputSchema } from "@/lib/modules/taxonomy/schemas";

type Params = { id: string };

export const PUT = route<Params>(async (req, { params }) => {
  await requireAdmin(req);
  await taxonomyApp.updateCategory(parseId((await params).id), await readJson(req, categoryInputSchema));
  return noContent();
});

export const DELETE = route<Params>(async (req, { params }) => {
  await requireAdmin(req);
  await taxonomyApp.deleteCategory(parseId((await params).id));
  return noContent();
});
