import { redis } from "@/lib/core/redis";
import { noContent, route } from "@/lib/http/handler";
import { parseId, visitorHash } from "@/lib/http/request";
import { postApp } from "@/lib/modules/posts/applications/post_app";

const DEDUPE_SECONDS = 6 * 3600;

/** Count a view at most once per visitor per 6 hours (best-effort when Redis is down). */
export const POST = route<{ id: string }>(async (req, { params }) => {
  const postId = parseId((await params).id);
  const client = redis();
  if (client?.status === "ready") {
    const fresh = await client.set(`view:${postId}:${visitorHash(req)}`, "1", "EX", DEDUPE_SECONDS, "NX").catch(() => "OK");
    if (fresh !== "OK") return noContent();
  }
  await postApp.recordView(postId);
  return noContent();
});
