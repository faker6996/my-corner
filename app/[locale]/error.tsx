"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("errors");

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main" className="wrap flex min-h-dvh flex-col justify-center py-24">
      <p className="eyebrow mb-6">{error.digest ? `ref ${error.digest}` : "500"}</p>
      <h1 className="display max-w-3xl text-6xl md:text-7xl">{t("errorTitle")}</h1>
      <p className="mt-6 max-w-xl text-lg text-muted-foreground">{t("errorBody")}</p>
      <div className="mt-10">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-12 items-center rounded-md bg-foreground px-5 text-sm font-medium text-background transition-transform active:translate-y-px"
        >
          {t("retry")}
        </button>
      </div>
    </main>
  );
}
