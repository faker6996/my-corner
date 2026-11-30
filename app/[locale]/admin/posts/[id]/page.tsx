import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AdminHeader } from "@/components/admin/admin-shell";
import { PostEditor } from "@/components/admin/posts/post-editor";
import { postApp } from "@/lib/modules/posts/applications/post_app";
import { taxonomyApp } from "@/lib/modules/taxonomy/applications/taxonomy_app";

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [t, post, categories, tags] = await Promise.all([
    getTranslations("admin.editor"),
    postApp.getForAdmin(id).catch(() => null),
    taxonomyApp.adminCategories(),
    taxonomyApp.adminTags(),
  ]);
  if (!post) notFound();
  const translations = await postApp.translationsForAdmin(post);
  const other = translations.find((tr) => tr.locale !== post.locale);
  const pairedPost = other ? await postApp.getForAdmin(other.id).catch(() => null) : null;

  return (
    <>
      <AdminHeader title={t("editTitle")} />
      <PostEditor post={post} pairedPost={pairedPost} translations={translations} categories={categories} tags={tags} />
    </>
  );
}
