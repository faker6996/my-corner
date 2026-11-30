import { noContent, route } from "@/lib/http/handler";
import { rateLimit } from "@/lib/http/rate-limit";
import { readJson, visitorHash } from "@/lib/http/request";
import { contactApp, contactInputSchema } from "@/lib/modules/contact/contact_module";

export const POST = route(async (req) => {
  const visitor = visitorHash(req);
  await rateLimit("contact", visitor, 3, 10 * 60);
  const input = await readJson(req, contactInputSchema);
  await contactApp.submit(input, visitor);
  return noContent();
});
