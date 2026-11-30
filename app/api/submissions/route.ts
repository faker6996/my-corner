import { created, route } from "@/lib/http/handler";
import { rateLimit } from "@/lib/http/rate-limit";
import { readJson, visitorHash } from "@/lib/http/request";
import { submissionApp } from "@/lib/modules/submissions/applications/submission_app";
import { submissionInputSchema } from "@/lib/modules/submissions/schemas";

// Guest article: stored as pending, never public until an admin approves it.
export const POST = route(async (req) => {
  const visitor = visitorHash(req);
  await rateLimit("submission", visitor, 3, 24 * 60 * 60);
  const input = await readJson(req, submissionInputSchema);
  return created(await submissionApp.submit(input, visitor));
});
