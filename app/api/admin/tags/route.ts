import { requireAdmin } from "@/lib/auth/session";
import { created, ok, route } from "@/lib/http/handler";
import { readJson } from "@/lib/http/request";
import { taxonomyApp } from "@/lib/modules/taxonomy/applications/taxonomy_app";
import { tagInputSchema } from "@/lib/modules/taxonomy/schemas";

export const GET = route(async (req) => {
  await requireAdmin(req);
  return ok(await taxonomyApp.adminTags());
});

export const POST = route(async (req) => {
  await requireAdmin(req);
  const id = await taxonomyApp.createTag(await readJson(req, tagInputSchema));
  return created({ id });
});
