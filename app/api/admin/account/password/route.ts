import { clearSessionCookies } from "@/lib/auth/cookies";
import { requireAdmin } from "@/lib/auth/session";
import { noContent, route } from "@/lib/http/handler";
import { readJson } from "@/lib/http/request";
import { authApp } from "@/lib/modules/auth/applications/auth_app";
import { changePasswordSchema } from "@/lib/modules/auth/schemas";

/** Changing the password signs out every session, including this one. */
export const POST = route(async (req) => {
  const session = await requireAdmin(req);
  const { currentPassword, newPassword } = await readJson(req, changePasswordSchema);
  await authApp.changePassword(session.userId, currentPassword, newPassword);
  const res = noContent();
  clearSessionCookies(res);
  return res;
});
