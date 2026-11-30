import { getTranslations } from "next-intl/server";
import { AdminHeader } from "@/components/admin/admin-shell";
import { DocLinksManager } from "@/components/admin/projects-manager";

export default async function AdminDocsPage() {
  const t = await getTranslations("admin.docs");
  return (
    <>
      <AdminHeader title={t("title")} description={t("description")} />
      <DocLinksManager />
    </>
  );
}
