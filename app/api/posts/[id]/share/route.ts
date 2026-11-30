import { noContent, route } from "@/lib/http/handler";
import { rateLimit } from "@/lib/http/rate-limit";
import { parseId, readJson, visitorHash } from "@/lib/http/request";
import { engagementApp } from "@/lib/modules/engagement/applications/engagement_app";
import { shareInputSchema } from "@/lib/modules/engagement/schemas";

export const POST = route<{ id: string }>(async (req, { params }) => {
  const postId = parseId((await params).id);
  await rateLimit("share", visitorHash(req), 20, 60);
  const { platform } = await readJson(req, shareInputSchema);
  await engagementApp.share(postId, platform);
  return noContent();
});
