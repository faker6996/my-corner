import { requireAdmin } from "@/lib/auth/session";
import { created, ok, route } from "@/lib/http/handler";
import { readJson } from "@/lib/http/request";
import { taxonomyApp } from "@/lib/modules/taxonomy/applications/taxonomy_app";
import { categoryInputSchema } from "@/lib/modules/taxonomy/schemas";

export const GET = route(async (req) => {
  await requireAdmin(req);
  return ok(await taxonomyApp.adminCategories());
});

export const POST = route(async (req) => {
  await requireAdmin(req);
  const id = await taxonomyApp.createCategory(await readJson(req, categoryInputSchema));
  return created({ id });
});
