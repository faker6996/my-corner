import { getTranslations } from "next-intl/server";
import { AdminHeader } from "@/components/admin/admin-shell";
import { ContentEditor } from "@/components/admin/content-editor";

export default async function AdminContentPage() {
  const t = await getTranslations("admin.content");
  return (
    <>
      <AdminHeader title={t("title")} description={t("description")} />
      <ContentEditor />
    </>
  );
}
