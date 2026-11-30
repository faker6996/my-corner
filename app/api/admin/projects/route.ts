import { requireAdmin } from "@/lib/auth/session";
import { created, ok, route } from "@/lib/http/handler";
import { readJson } from "@/lib/http/request";
import { projectApp } from "@/lib/modules/projects/applications/project_app";
import { projectInputSchema } from "@/lib/modules/projects/schemas";

export const GET = route(async (req) => {
  await requireAdmin(req);
  return ok(await projectApp.listProjects());
});

export const POST = route(async (req) => {
  await requireAdmin(req);
  const id = await projectApp.createProject(await readJson(req, projectInputSchema));
  return created({ id });
});
