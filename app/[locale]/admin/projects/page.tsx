import { getTranslations } from "next-intl/server";
import { AdminHeader } from "@/components/admin/admin-shell";
import { ProjectsManager } from "@/components/admin/projects-manager";

export default async function AdminProjectsPage() {
  const t = await getTranslations("admin.projects");
  return (
    <>
      <AdminHeader title={t("title")} description={t("description")} />
      <ProjectsManager />
    </>
  );
}
