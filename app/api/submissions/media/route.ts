import { badRequest } from "@/lib/http/errors";
import { created, route } from "@/lib/http/handler";
import { rateLimit } from "@/lib/http/rate-limit";
import { visitorHash } from "@/lib/http/request";
import { storeUpload } from "@/lib/modules/media/media_module";

const GUEST_MAX_BYTES = 4 * 1024 * 1024;

// Images for guest articles: images only, smaller cap, own rate-limit bucket.
export const POST = route(async (req) => {
  await rateLimit("submission-media", visitorHash(req), 12, 60 * 60);
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw badRequest("Missing file");
  const media = await storeUpload(file, { maxBytes: GUEST_MAX_BYTES, imagesOnly: true });
  return created({ url: media.url });
});
