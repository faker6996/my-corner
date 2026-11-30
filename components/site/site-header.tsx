"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Menu } from "lucide-react";
import { Sheet } from "@underverse-ui/underverse";
import { Link, usePathname } from "@/i18n/navigation";
import { LocaleSwitch } from "@/components/ui/locale-switch";
import { ThemeSwitch } from "@/components/ui/theme-switch";
import { NAV_ITEMS } from "@/lib/site";
import { cn } from "@/lib/utils";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-mono text-[15px] font-medium tracking-tight", className)}>
      bachtv<span className="text-signal">.</span>
    </span>
  );
}

export function SiteHeader() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b transition-[background-color,border-color] duration-300",
        scrolled ? "border-line bg-background/85 backdrop-blur-md" : "border-transparent bg-background",
      )}
    >
      <div className="wrap flex h-16 items-center justify-between gap-6">
        <Link href="/" className="flex min-h-11 items-center" aria-label={t("home")}>
          <Wordmark />
        </Link>

        <nav aria-label={t("primary")} className="hidden md:block">
          <ul className="flex items-center gap-1">
            {NAV_ITEMS.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={cn(
                    "relative inline-flex min-h-11 items-center px-3 text-sm transition-colors",
                    isActive(item.href) ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t(item.key)}
                  {isActive(item.href) && <span aria-hidden className="absolute inset-x-3 bottom-2 h-px bg-signal" />}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <LocaleSwitch className="hidden sm:flex" />
          <ThemeSwitch />
          <button
            type="button"
            className="inline-flex size-11 items-center justify-center rounded-md md:hidden"
            aria-label={open ? t("closeMenu") : t("openMenu")}
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <Menu className="size-5" />
          </button>
        </div>
      </div>

      <Sheet open={open} onOpenChange={setOpen} side="right" size="full" title={<Wordmark />}>
        <nav aria-label={t("primary")} className="flex h-full flex-col">
          <ul className="flex flex-col">
            {NAV_ITEMS.map((item, i) => (
              <li key={item.key} className="border-b border-line">
                <Link href={item.href} className="flex min-h-16 items-baseline gap-4 py-3">
                  <span className="eyebrow">{String(i + 1).padStart(2, "0")}</span>
                  <span className="display text-4xl">{t(item.key)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <LocaleSwitch className="mt-8 self-start" />
        </nav>
      </Sheet>
    </header>
  );
}
