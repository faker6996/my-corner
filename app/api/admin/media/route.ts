import { requireAdmin } from "@/lib/auth/session";
import { badRequest } from "@/lib/http/errors";
import { created, route } from "@/lib/http/handler";
import { storeUpload } from "@/lib/modules/media/media_module";

export const POST = route(async (req) => {
  await requireAdmin(req);
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw badRequest("Missing file");
  return created(await storeUpload(file));
});
