import { getTranslations } from "next-intl/server";
import { AdminHeader } from "@/components/admin/admin-shell";
import { CommentsModeration } from "@/components/admin/moderation";

export default async function AdminCommentsPage() {
  const t = await getTranslations("admin.comments");
  return (
    <>
      <AdminHeader title={t("title")} description={t("description")} />
      <CommentsModeration />
    </>
  );
}
