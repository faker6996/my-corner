"use client";

import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button, Input, PasswordInput } from "@underverse-ui/underverse";
import { Link } from "@/i18n/navigation";
import { ApiRequestError, api } from "@/lib/client/api";

function useSubmit() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const run = async (fn: () => Promise<void>, messageFor: (e: unknown) => string) => {
    setPending(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(messageFor(e));
    } finally {
      setPending(false);
    }
  };
  return { pending, error, run };
}

function Heading({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="mb-8">
      <h1 className="display text-5xl">{title}</h1>
      {lead && <p className="mt-3 text-muted-foreground">{lead}</p>}
    </div>
  );
}

export function LoginForm({ next }: { next: string }) {
  const t = useTranslations("auth");
  const { pending, error, run } = useSubmit();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    run(
      async () => {
        await api.post("/api/auth/login", data);
        window.location.assign(next);
      },
      (e) => (e instanceof ApiRequestError && e.status === 429 ? t("tooMany") : e instanceof ApiRequestError && e.status === 401 ? t("invalid") : t("failed")),
    );
  };

  return (
    <>
      <Heading title={t("loginTitle")} lead={t("loginLead")} />
      <form onSubmit={submit} className="space-y-5">
        <Input name="email" type="email" label={t("email")} autoComplete="username" required autoFocus />
        <PasswordInput name="password" label={t("password")} autoComplete="current-password" required />
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" variant="primary" size="lg" fullWidth loading={pending}>
          {t("signIn")}
        </Button>
      </form>
      <Link href="/forgot-password" className="link-draw mt-6 inline-flex min-h-11 items-center text-sm text-muted-foreground">
        {t("forgot")}
      </Link>
    </>
  );
}

export function ForgotPasswordForm() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const { pending, error, run } = useSubmit();
  const [sent, setSent] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "");
    run(
      async () => {
        await api.post("/api/auth/forgot-password", { email, locale });
        setSent(true);
      },
      (e) => (e instanceof ApiRequestError && e.status === 429 ? t("tooMany") : t("failed")),
    );
  };

  return (
    <>
      <Heading title={t("forgotTitle")} lead={sent ? t("forgotSent") : t("forgotLead")} />
      {!sent && (
        <form onSubmit={submit} className="space-y-5">
          <Input name="email" type="email" label={t("email")} autoComplete="username" required autoFocus />
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" variant="primary" size="lg" fullWidth loading={pending}>
            {t("sendLink")}
          </Button>
        </form>
      )}
      <Link href="/login" className="link-draw mt-6 inline-flex min-h-11 items-center text-sm text-muted-foreground">
        {t("backToLogin")}
      </Link>
    </>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const t = useTranslations("auth");
  const { pending, error, run } = useSubmit();
  const [done, setDone] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    if (password !== String(form.get("confirm") ?? "")) {
      run(async () => Promise.reject(new Error("mismatch")), () => t("mismatch"));
      return;
    }
    run(
      async () => {
        await api.post("/api/auth/reset-password", { token, password });
        setDone(true);
      },
      (e) => (e instanceof ApiRequestError && e.status === 422 ? t("passwordRule") : e instanceof ApiRequestError ? e.message : t("failed")),
    );
  };

  return (
    <>
      <Heading title={t("resetTitle")} lead={done ? t("resetDone") : t("resetLead")} />
      {!done && token && (
        <form onSubmit={submit} className="space-y-5">
          <PasswordInput name="password" label={t("newPassword")} autoComplete="new-password" required minLength={10} description={t("passwordRule")} />
          <PasswordInput name="confirm" label={t("confirmPassword")} autoComplete="new-password" required />
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" variant="primary" size="lg" fullWidth loading={pending}>
            {t("savePassword")}
          </Button>
        </form>
      )}
      {!token && <p className="text-destructive">{t("tokenMissing")}</p>}
      <Link href="/login" className="link-draw mt-6 inline-flex min-h-11 items-center text-sm text-muted-foreground">
        {t("backToLogin")}
      </Link>
    </>
  );
}
