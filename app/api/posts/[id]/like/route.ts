import { ok, route } from "@/lib/http/handler";
import { rateLimit } from "@/lib/http/rate-limit";
import { parseId, visitorHash } from "@/lib/http/request";
import { engagementApp } from "@/lib/modules/engagement/applications/engagement_app";

type Params = { id: string };

export const GET = route<Params>(async (req, { params }) => {
  const postId = parseId((await params).id);
  return ok(await engagementApp.likeState(postId, visitorHash(req)));
});

export const POST = route<Params>(async (req, { params }) => {
  const postId = parseId((await params).id);
  const visitor = visitorHash(req);
  await rateLimit("like", visitor, 30, 60);
  return ok(await engagementApp.toggleLike(postId, visitor));
});
