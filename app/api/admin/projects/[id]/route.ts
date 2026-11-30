import { requireAdmin } from "@/lib/auth/session";
import { noContent, route } from "@/lib/http/handler";
import { parseId, readJson } from "@/lib/http/request";
import { projectApp } from "@/lib/modules/projects/applications/project_app";
import { projectInputSchema } from "@/lib/modules/projects/schemas";

type Params = { id: string };

export const PUT = route<Params>(async (req, { params }) => {
  await requireAdmin(req);
  await projectApp.updateProject(parseId((await params).id), await readJson(req, projectInputSchema));
  return noContent();
});

export const DELETE = route<Params>(async (req, { params }) => {
  await requireAdmin(req);
  await projectApp.deleteProject(parseId((await params).id));
  return noContent();
});
