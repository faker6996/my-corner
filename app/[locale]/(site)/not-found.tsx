import { getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/site/primitives";

export default async function NotFound() {
  const t = await getTranslations("errors");
  return (
    <section className="wrap flex min-h-[70dvh] flex-col justify-center py-24" data-enter>
      <p className="eyebrow mb-6" style={{ "--i": 0 } as React.CSSProperties}>
        404
      </p>
      <h1 className="display max-w-3xl text-6xl md:text-8xl" style={{ "--i": 1 } as React.CSSProperties}>
        {t("notFoundTitle")}
      </h1>
      <p className="mt-6 max-w-xl text-lg text-muted-foreground" style={{ "--i": 2 } as React.CSSProperties}>
        {t("notFoundBody")}
      </p>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row" style={{ "--i": 3 } as React.CSSProperties}>
        <ButtonLink href="/">{t("goHome")}</ButtonLink>
        <ButtonLink href="/blog" variant="secondary">
          {t("readBlog")}
        </ButtonLink>
      </div>
    </section>
  );
}
