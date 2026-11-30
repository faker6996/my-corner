import { created, ok, route } from "@/lib/http/handler";
import { rateLimit } from "@/lib/http/rate-limit";
import { parseId, readJson, visitorHash } from "@/lib/http/request";
import { engagementApp } from "@/lib/modules/engagement/applications/engagement_app";
import { commentInputSchema } from "@/lib/modules/engagement/schemas";

type Params = { id: string };

export const GET = route<Params>(async (_req, { params }) => {
  const postId = parseId((await params).id);
  return ok(await engagementApp.comments(postId));
});

export const POST = route<Params>(async (req, { params }) => {
  const postId = parseId((await params).id);
  const visitor = visitorHash(req);
  await rateLimit("comment", visitor, 5, 10 * 60);
  const input = await readJson(req, commentInputSchema);
  return created(await engagementApp.addComment(postId, input, visitor));
});
