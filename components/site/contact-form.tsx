"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button, Input, Textarea } from "@underverse-ui/underverse";
import { api, ApiRequestError } from "@/lib/client/api";

type Status = "idle" | "sending" | "sent" | "error";

export function ContactForm() {
  const t = useTranslations("contact");
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [errorText, setErrorText] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    setStatus("sending");
    setErrors({});
    try {
      await api.post("/api/contact", data);
      form.reset();
      setStatus("sent");
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setErrors(error.fieldErrors());
        setErrorText(error.status === 429 ? t("tooMany") : error.status === 422 ? t("checkFields") : t("failed"));
      } else {
        setErrorText(t("failed"));
      }
      setStatus("error");
    }
  };

  if (status === "sent") {
    return (
      <div role="status" className="rounded-lg border border-line bg-card p-8">
        <p className="display text-4xl">{t("sentTitle")}</p>
        <p className="mt-3 text-muted-foreground">{t("sentBody")}</p>
        <button type="button" className="link-draw mt-6 text-sm" onClick={() => setStatus("idle")}>
          {t("sendAnother")}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Input name="name" label={t("name")} autoComplete="name" required minLength={2} maxLength={100} error={errors.name && t("nameError")} />
        <Input name="email" type="email" label={t("email")} autoComplete="email" required maxLength={150} error={errors.email && t("emailError")} />
      </div>
      <Input name="subject" label={t("subject")} maxLength={200} />
      <Textarea name="message" label={t("message")} required minLength={10} maxLength={5000} rows={7} error={errors.message && t("messageError")} />
      {/* Honeypot, hidden from people and assistive tech */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {status === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {errorText}
        </p>
      )}
      <Button type="submit" variant="primary" size="lg" loading={status === "sending"}>
        {t("send")}
      </Button>
    </form>
  );
}
