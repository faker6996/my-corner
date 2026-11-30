import { requireAdmin } from "@/lib/auth/session";
import { noContent, ok, route } from "@/lib/http/handler";
import { readJson } from "@/lib/http/request";
import { projectApp } from "@/lib/modules/projects/applications/project_app";
import { repoVisibilitySchema } from "@/lib/modules/projects/schemas";

/** Public GitHub repos with their visibility on the /projects page. */
export const GET = route(async (req) => {
  await requireAdmin(req);
  return ok(await projectApp.githubOverview());
});

export const PATCH = route(async (req) => {
  await requireAdmin(req);
  const { fullName, hidden } = await readJson(req, repoVisibilitySchema);
  await projectApp.setRepoHidden(fullName, hidden);
  return noContent();
});
