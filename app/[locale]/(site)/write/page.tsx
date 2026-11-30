import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@/components/site/primitives";
import { SubmissionForm } from "@/components/site/submission-form";
import type { Locale } from "@/lib/models";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "write" });
  return { title: t("title"), description: t("lead"), ...pageMeta(locale, "/write") };
}

export default async function WritePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("write");

  return (
    <>
      <PageHeader label={t("label")} title={t("title")} lead={t("lead")} />
      <section className="wrap grid gap-16 pb-32 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <SubmissionForm />
        </div>
        <aside className="space-y-6 lg:col-span-3 lg:col-start-10">
          <p className="eyebrow">{t("guideLabel")}</p>
          <ul className="space-y-4 text-sm text-muted-foreground">
            <li>{t("guide1")}</li>
            <li>{t("guide2")}</li>
            <li>{t("guide3")}</li>
            <li>{t("guide4")}</li>
          </ul>
        </aside>
      </section>
    </>
  );
}
