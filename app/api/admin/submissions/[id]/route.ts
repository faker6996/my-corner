import { requireAdmin } from "@/lib/auth/session";
import { noContent, ok, route } from "@/lib/http/handler";
import { parseId, readJson } from "@/lib/http/request";
import { submissionApp } from "@/lib/modules/submissions/applications/submission_app";
import { submissionReviewSchema } from "@/lib/modules/submissions/schemas";

type Params = { id: string };

export const GET = route<Params>(async (req, { params }) => {
  await requireAdmin(req);
  return ok(await submissionApp.getForReview(parseId((await params).id)));
});

export const PATCH = route<Params>(async (req, { params }) => {
  const session = await requireAdmin(req);
  const id = parseId((await params).id);
  return ok(await submissionApp.review(id, await readJson(req, submissionReviewSchema), session.userId));
});

export const DELETE = route<Params>(async (req, { params }) => {
  await requireAdmin(req);
  await submissionApp.remove(parseId((await params).id));
  return noContent();
});
