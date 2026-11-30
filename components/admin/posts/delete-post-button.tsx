"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { api } from "@/lib/client/api";

export function DeletePostButton({ id, title }: { id: number; title: string }) {
  const t = useTranslations("admin.posts");
  const router = useRouter();
  return (
    <ConfirmButton
      label={t("delete")}
      title={t("deleteTitle")}
      description={t("deleteBody", { title })}
      onConfirm={async () => {
        await api.delete(`/api/admin/posts/${id}`);
        router.refresh();
      }}
    />
  );
}
