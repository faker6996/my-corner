import { getTranslations } from "next-intl/server";
import { AdminHeader } from "@/components/admin/admin-shell";
import { ChangePasswordForm } from "@/components/admin/change-password-form";

export default async function AdminAccountPage() {
  const t = await getTranslations("admin.account");
  return (
    <>
      <AdminHeader title={t("title")} />
      <ChangePasswordForm />
    </>
  );
}
