import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowUpRight } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/site/primitives";
import type { Locale } from "@/lib/models";
import { projectApp } from "@/lib/modules/projects/applications/project_app";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "docs" });
  return { title: t("title"), description: t("lead"), alternates: { canonical: `/${locale}/docs`, languages: { vi: "/vi/docs", en: "/en/docs" } } };
}

export default async function DocsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, docs] = await Promise.all([getTranslations("docs"), projectApp.docs(locale)]);

  return (
    <>
      <PageHeader label={t("label")} title={t("title")} lead={t("lead")} />
      <section className="wrap pb-32">
        {docs.length === 0 ? (
          <EmptyState title={t("empty")} />
        ) : (
          <ul className="grid gap-6 md:grid-cols-2">
            {docs.map((doc, i) => (
              <li key={doc.id}>
                <a
                  href={doc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-full flex-col rounded-lg border border-line bg-card p-6 card-lift md:p-8"
                >
                  <div className="flex items-start justify-between gap-4">
                    <span className="eyebrow text-signal-ink">{String(i + 1).padStart(2, "0")}</span>
                    <ArrowUpRight
                      aria-hidden
                      className="size-5 text-muted-foreground transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground"
                    />
                  </div>
                  <h2 className="display mt-10 text-4xl">{doc.title}</h2>
                  {doc.description && <p className="mt-3 text-muted-foreground">{doc.description}</p>}
                  <div className="eyebrow mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-8">
                    <span>{new URL(doc.url).host}</span>
                    {doc.npm && (
                      <span>
                        {doc.npm.name}@{doc.npm.version}
                      </span>
                    )}
                  </div>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
