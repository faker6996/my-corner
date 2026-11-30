import { requireAdmin } from "@/lib/auth/session";
import { ok, route } from "@/lib/http/handler";
import { readQuery } from "@/lib/http/request";
import { submissionApp } from "@/lib/modules/submissions/applications/submission_app";
import { submissionsQuerySchema } from "@/lib/modules/submissions/schemas";

export const GET = route(async (req) => {
  await requireAdmin(req);
  return ok(await submissionApp.list(readQuery(req, submissionsQuerySchema)));
});
