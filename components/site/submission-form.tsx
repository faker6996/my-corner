"use client";

import dynamic from "next/dynamic";
import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button, Checkbox, Input, SegmentedControl, Skeleton, Textarea } from "@underverse-ui/underverse";
import { api, ApiRequestError } from "@/lib/client/api";
import { uploadGuestImage } from "@/lib/client/upload";

const UEditor = dynamic(() => import("@underverse-ui/underverse/ueditor"), {
  ssr: false,
  loading: () => <Skeleton className="h-105 w-full" variant="rounded" />,
});

type Status = "idle" | "sending" | "sent" | "error";
type Lang = "vi" | "en";

/** Public form for guest articles. Submissions wait for admin review; nothing is published from here. */
export function SubmissionForm() {
  const t = useTranslations("write");
  const pageLocale = useLocale() as Lang;
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [errorText, setErrorText] = useState("");
  const [content, setContent] = useState("");
  const [language, setLanguage] = useState<Lang>(pageLocale);
  // Remount the editor after a successful send so it starts empty.
  const [editorKey, setEditorKey] = useState(0);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    // noValidate turns off native checks, so the consent box is enforced here.
    if (!data.consent) {
      setErrors({ consent: "required" });
      setErrorText(t("consentError"));
      setStatus("error");
      return;
    }
    setStatus("sending");
    setErrors({});
    try {
      await api.post("/api/submissions", {
        authorName: data.authorName,
        authorEmail: data.authorEmail,
        title: data.title,
        excerpt: data.excerpt,
        content,
        locale: language,
        website: data.website,
      });
      form.reset();
      setContent("");
      setEditorKey((k) => k + 1);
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
        <button type="button" className="link-draw mt-6 min-h-11 text-sm" onClick={() => setStatus("idle")}>
          {t("sendAnother")}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <Input name="authorName" label={t("name")} autoComplete="name" required minLength={2} maxLength={80} error={errors.authorName && t("nameError")} />
        <Input
          name="authorEmail"
          type="email"
          label={t("email")}
          autoComplete="email"
          required
          maxLength={150}
          description={t("emailHint")}
          error={errors.authorEmail && t("emailError")}
        />
      </div>

      <div>
        <p id="write-language" className="mb-2 text-sm font-medium">
          {t("language")}
        </p>
        <SegmentedControl
          aria-labelledby="write-language"
          size="sm"
          value={language}
          onValueChange={(value) => setLanguage(value as Lang)}
          items={[
            { value: "vi", label: "Tiếng Việt" },
            { value: "en", label: "English" },
          ]}
        />
      </div>

      <Input name="title" label={t("articleTitle")} required minLength={10} maxLength={255} error={errors.title && t("titleError")} />
      <Textarea name="excerpt" label={t("excerpt")} description={t("excerptHint")} maxLength={400} rows={2} />

      <div>
        <p className="mb-2 text-sm font-medium">{t("content")}</p>
        <UEditor
          key={editorKey}
          content=""
          onHtmlChange={setContent}
          outputDebounceMs={250}
          placeholder={t("contentPlaceholder")}
          uploadImage={uploadGuestImage}
          uploadImageForSave={uploadGuestImage}
          imageInsertMode="upload"
          showCharacterCount
          variant="full"
          minHeight={420}
          ariaLabel={t("content")}
        />
        <p className={errors.content ? "mt-2 text-sm text-destructive" : "mt-2 text-sm text-muted-foreground"}>
          {errors.content ? t("contentError") : t("contentHint")}
        </p>
      </div>

      <div>
        <Checkbox name="consent" required label={t("consent")} />
      </div>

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
