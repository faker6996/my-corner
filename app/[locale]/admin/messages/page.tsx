import { getTranslations } from "next-intl/server";
import { AdminHeader } from "@/components/admin/admin-shell";
import { MessagesInbox } from "@/components/admin/moderation";

export default async function AdminMessagesPage() {
  const t = await getTranslations("admin.messages");
  return (
    <>
      <AdminHeader title={t("title")} />
      <MessagesInbox />
    </>
  );
}
