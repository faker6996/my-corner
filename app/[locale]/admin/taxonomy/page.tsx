import { getTranslations } from "next-intl/server";
import { AdminHeader } from "@/components/admin/admin-shell";
import { CategoriesManager, TagsManager } from "@/components/admin/taxonomy-manager";

export default async function TaxonomyPage() {
  const t = await getTranslations("admin.taxonomy");
  return (
    <>
      <AdminHeader title={t("title")} description={t("description")} />
      <div className="grid gap-8 xl:grid-cols-2">
        <CategoriesManager />
        <TagsManager />
      </div>
    </>
  );
}
