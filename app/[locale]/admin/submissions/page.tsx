import { getTranslations } from "next-intl/server";
import { AdminHeader } from "@/components/admin/admin-shell";
import { SubmissionsReview } from "@/components/admin/submissions-review";

export default async function AdminSubmissionsPage() {
  const t = await getTranslations("admin.submissions");
  return (
    <>
      <AdminHeader title={t("title")} />
      <SubmissionsReview />
    </>
  );
}
