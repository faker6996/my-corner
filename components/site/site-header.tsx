"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowUpRight, ChevronDown, Menu, X } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { LocaleSwitch } from "@/components/ui/locale-switch";
import { ThemeSwitch } from "@/components/ui/theme-switch";
import { Wordmark } from "@/components/ui/logo";
import { cn } from "@/lib/utils";
import { CopyCommand } from "./copy-command";

export interface NavWorkItem {
  title: string;
  description: string | null;
  href: string;
  meta: string | null;
}

export interface NavWork {
  libraries: NavWorkItem[];
  projects: NavWorkItem[];
  spotlight: { title: string; install: string; version: string | null; docsUrl: string | null } | null;
}

const WORDS = [
  { key: "blog", href: "/blog" },
  { key: "docs", href: "/docs" },
  { key: "about", href: "/about" },
] as const;

const OPEN_DELAY = 150;

const MOBILE_ITEMS = [
  { key: "projects", href: "/projects" },
  ...WORDS,
  { key: "contact", href: "/contact" },
] as const;

function WorkColumn({ label, items }: { label: string; items: NavWorkItem[] }) {
  if (!items.length) return null;
  return (
    <div>
      <p className="eyebrow mb-4">{label}</p>
      <ul className="space-y-1">
        {items.map((item) => (
          <li key={item.title}>
            <a href={item.href} target="_blank" rel="noopener noreferrer" className="group -mx-3 block rounded-md px-3 py-2.5 transition-colors hover:bg-muted">
              <span className="flex items-center justify-between gap-3">
                <span className="font-medium">{item.title}</span>
                {item.meta && <span className="eyebrow">{item.meta}</span>}
              </span>
              {item.description && <span className="mt-0.5 line-clamp-1 block text-sm text-muted-foreground">{item.description}</span>}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Fixed, opaque bar with a hairline; "Projects" opens a full-width panel of the real libraries and projects. */
export function SiteHeader({ work }: { work: NavWork }) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const hasWork = work.libraries.length + work.projects.length > 0;

  const schedule = (open: boolean) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setPanelOpen(open), OPEN_DELAY);
  };

  useEffect(() => {
    setSheetOpen(false);
    setPanelOpen(false);
  }, [pathname]);

  // Mobile menu: lock page scroll, close on Escape, move focus in and back out.
  useEffect(() => {
    if (!sheetOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSheetOpen(false);
    window.addEventListener("keydown", onKey);
    const trigger = menuButton.current;
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
      trigger?.focus();
    };
  }, [sheetOpen]);

  useEffect(() => {
    if (!panelOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPanelOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panelOpen]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const wordClass = (active: boolean) =>
    cn(
      "relative inline-flex min-h-11 items-center px-3 text-[15px] font-medium transition-colors",
      active ? "text-foreground after:absolute after:inset-x-3 after:bottom-1.5 after:h-0.5 after:bg-signal" : "text-muted-foreground hover:text-foreground",
    );

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-background" onMouseLeave={() => schedule(false)}>
      <div className="wrap flex h-16 items-center justify-between gap-6">
        <Link href="/" className="flex min-h-11 items-center" aria-label={t("home")}>
          <Wordmark />
        </Link>

        <nav aria-label={t("primary")} className="hidden lg:block">
          <ul className="flex items-center">
            <li className="flex items-center" onMouseEnter={() => hasWork && schedule(true)}>
              <Link href="/projects" aria-current={isActive("/projects") ? "page" : undefined} className={wordClass(isActive("/projects"))}>
                {t("projects")}
              </Link>
              {hasWork && (
                <button
                  type="button"
                  aria-expanded={panelOpen}
                  aria-controls="nav-work-panel"
                  aria-label={t("openProjectsMenu")}
                  onClick={() => setPanelOpen((v) => !v)}
                  className="-ml-2 inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                >
                  <ChevronDown className={cn("size-4 transition-transform duration-200", panelOpen && "rotate-180")} />
                </button>
              )}
            </li>
            {WORDS.map((item) => (
              <li key={item.key} onMouseEnter={() => schedule(false)}>
                <Link href={item.href} aria-current={isActive(item.href) ? "page" : undefined} className={wordClass(isActive(item.href))}>
                  {t(item.key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <LocaleSwitch className="hidden md:flex" />
          <ThemeSwitch className="hidden md:flex" />
          <Link
            href="/contact"
            className="hidden h-[38px] items-center rounded-md bg-foreground px-4 text-sm font-medium text-background transition-[transform,background-color] hover:bg-ink-soft active:translate-y-px md:inline-flex"
          >
            {t("contact")}
          </Link>
          <button
            ref={menuButton}
            type="button"
            className="-mr-2 inline-flex size-11 items-center justify-center rounded-md text-foreground transition-colors hover:bg-muted lg:hidden"
            aria-label={sheetOpen ? t("closeMenu") : t("openMenu")}
            aria-expanded={sheetOpen}
            aria-controls="mobile-menu"
            onClick={() => setSheetOpen(true)}
          >
            <Menu className="size-5" />
          </button>
        </div>
      </div>

      {hasWork && (
        <div
          id="nav-work-panel"
          onMouseEnter={() => schedule(true)}
          className={cn("absolute inset-x-0 top-full hidden border-b border-line bg-background", panelOpen && "lg:block")}
        >
          <div className="wrap grid grid-cols-12 gap-10 py-10">
            <div className="col-span-4">
              <WorkColumn label={t("libraries")} items={work.libraries} />
            </div>
            <div className="col-span-4">
              <WorkColumn label={t("projectsColumn")} items={work.projects} />
              <Link href="/projects" className="group mt-6 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium">
                <span className="link-draw">{t("allProjects")}</span>
                <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </div>
            {work.spotlight && (
              <div className="col-span-4 rounded-lg border border-line bg-muted p-6">
                <div className="flex items-baseline justify-between">
                  <p className="display text-3xl">{work.spotlight.title}</p>
                  {work.spotlight.version && <p className="eyebrow">v{work.spotlight.version}</p>}
                </div>
                <div className="mt-5">
                  <CopyCommand command={work.spotlight.install} />
                </div>
                {work.spotlight.docsUrl && (
                  <a href={work.spotlight.docsUrl} target="_blank" rel="noopener noreferrer" className="group mt-5 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium">
                    <span className="link-draw">{t("readDocs")}</span>
                    <ArrowUpRight className="size-4" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {sheetOpen && (
        <div id="mobile-menu" role="dialog" aria-modal="true" aria-label={t("primary")} className="fixed inset-0 z-[60] flex flex-col bg-background lg:hidden">
          <div className="wrap flex h-16 shrink-0 items-center justify-between border-b border-line">
            <Link href="/" className="flex min-h-11 items-center" aria-label={t("home")}>
              <Wordmark />
            </Link>
            <button
              ref={closeButton}
              type="button"
              onClick={() => setSheetOpen(false)}
              aria-label={t("closeMenu")}
              className="-mr-2 inline-flex size-11 items-center justify-center rounded-md transition-colors hover:bg-muted"
            >
              <X className="size-5" />
            </button>
          </div>

          <nav aria-label={t("primary")} className="wrap flex-1 overflow-y-auto py-4">
            <ul>
              {MOBILE_ITEMS.map((item, i) => (
                <li key={item.key} className="border-b border-line">
                  <Link
                    href={item.href}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className={cn("group flex min-h-[68px] items-center gap-4", isActive(item.href) && "text-signal-ink")}
                  >
                    <span className="eyebrow w-6">{String(i + 1).padStart(2, "0")}</span>
                    <span className="display flex-1 text-[2.6rem] leading-none">{t(item.key)}</span>
                    <ArrowUpRight className="size-5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="wrap shrink-0 space-y-4 border-t border-line pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
            <div className="flex items-center justify-between gap-3">
              <LocaleSwitch />
              <ThemeSwitch />
            </div>
            <Link
              href="/contact"
              className="flex min-h-12 items-center justify-between rounded-md bg-foreground px-5 text-sm font-medium text-background active:translate-y-px"
            >
              {t("contact")}
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
