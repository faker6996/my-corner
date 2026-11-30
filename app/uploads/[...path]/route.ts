import { route } from "@/lib/http/handler";
import { readUpload } from "@/lib/modules/media/media_module";

/** Serves files saved at runtime under UPLOAD_DIR (Next only serves /public files present at build time). */
export const GET = route<{ path: string[] }>(async (_req, { params }) => {
  const { body, mime } = await readUpload((await params).path);
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
