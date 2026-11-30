import { requireAdmin } from "@/lib/auth/session";
import { noContent, route } from "@/lib/http/handler";
import { parseId, readJson } from "@/lib/http/request";
import { engagementApp } from "@/lib/modules/engagement/applications/engagement_app";
import { commentStatusSchema } from "@/lib/modules/engagement/schemas";

type Params = { id: string };

export const PATCH = route<Params>(async (req, { params }) => {
  await requireAdmin(req);
  const { status } = await readJson(req, commentStatusSchema);
  await engagementApp.setCommentStatus(parseId((await params).id), status);
  return noContent();
});

export const DELETE = route<Params>(async (req, { params }) => {
  await requireAdmin(req);
  await engagementApp.deleteComment(parseId((await params).id));
  return noContent();
});
