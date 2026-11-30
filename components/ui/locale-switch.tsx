"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

/** Two-letter language switch that keeps the current path. */
export function LocaleSwitch({ className }: { className?: string }) {
  const locale = useLocale();
  const t = useTranslations("common");
  const router = useRouter();
  const pathname = usePathname();

  const go = (next: AppLocale) => {
    router.replace(pathname, { locale: next });
  };

  return (
    <div role="group" aria-label={t("language")} className={cn("flex items-center rounded-md border border-line p-0.5 font-mono text-[11px]", className)}>
      {routing.locales.map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => go(code)}
          aria-pressed={code === locale}
          className={cn(
            "inline-flex h-8 min-w-8 items-center justify-center rounded-[4px] px-2 uppercase transition-colors",
            code === locale ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {code}
        </button>
      ))}
    </div>
  );
}
