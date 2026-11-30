"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button, PasswordInput } from "@underverse-ui/underverse";
import { api, ApiRequestError } from "@/lib/client/api";

export function ChangePasswordForm() {
  const t = useTranslations("admin.account");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get("newPassword"));
    if (newPassword !== String(form.get("confirm"))) {
      setError(t("mismatch"));
      return;
    }
    setPending(true);
    setError("");
    try {
      await api.post("/api/admin/account/password", { currentPassword: form.get("currentPassword"), newPassword });
      // Every session is revoked after a password change.
      window.location.assign(`/${document.documentElement.lang}/login`);
    } catch (err) {
      setError(err instanceof ApiRequestError && err.status === 422 ? t("rule") : err instanceof ApiRequestError ? err.message : t("failed"));
      setPending(false);
    }
  };

  return (
    <form onSubmit={submit} className="max-w-md space-y-5 rounded-lg border border-line bg-card p-6">
      <h2 className="text-lg font-medium">{t("changePassword")}</h2>
      <PasswordInput name="currentPassword" label={t("current")} autoComplete="current-password" required />
      <PasswordInput name="newPassword" label={t("new")} autoComplete="new-password" required minLength={10} description={t("rule")} />
      <PasswordInput name="confirm" label={t("confirm")} autoComplete="new-password" required />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <p className="text-sm text-muted-foreground">{t("signOutNote")}</p>
      <Button type="submit" variant="primary" loading={pending}>
        {t("save")}
      </Button>
    </form>
  );
}
