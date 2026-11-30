import { getLocale, getTranslations } from "next-intl/server";
import { AdminHeader } from "@/components/admin/admin-shell";
import { PostEditor } from "@/components/admin/posts/post-editor";
import type { Locale } from "@/lib/models";
import { taxonomyApp } from "@/lib/modules/taxonomy/applications/taxonomy_app";

export default async function NewPostPage() {
  const [locale, t, categories, tags] = await Promise.all([
    getLocale(),
    getTranslations("admin.editor"),
    taxonomyApp.adminCategories(),
    taxonomyApp.adminTags(),
  ]);
  return (
    <>
      <AdminHeader title={t("newTitle")} />
      <PostEditor categories={categories} tags={tags} defaultLocale={locale as Locale} />
    </>
  );
}
