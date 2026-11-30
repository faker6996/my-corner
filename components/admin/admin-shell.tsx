"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import {
  ExternalLink,
  FileText,
  FolderGit2,
  LayoutDashboard,
  LibraryBig,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  PanelsTopLeft,
  Tags,
  UserCog,
  type LucideIcon,
} from "lucide-react";
import { Sheet } from "@underverse-ui/underverse";
import { Wordmark } from "@/components/site/site-header";
import { LocaleSwitch } from "@/components/ui/locale-switch";
import { ThemeSwitch } from "@/components/ui/theme-switch";
import { Link, usePathname } from "@/i18n/navigation";
import { api } from "@/lib/client/api";
import { cn } from "@/lib/utils";

type NavKey = "dashboard" | "posts" | "taxonomy" | "comments" | "messages" | "projects" | "docs" | "content" | "account";

const NAV: { key: NavKey; href: string; icon: LucideIcon }[] = [
  { key: "dashboard", href: "/admin", icon: LayoutDashboard },
  { key: "posts", href: "/admin/posts", icon: FileText },
  { key: "taxonomy", href: "/admin/taxonomy", icon: Tags },
  { key: "comments", href: "/admin/comments", icon: MessageSquare },
  { key: "messages", href: "/admin/messages", icon: Mail },
  { key: "projects", href: "/admin/projects", icon: FolderGit2 },
  { key: "docs", href: "/admin/docs", icon: LibraryBig },
  { key: "content", href: "/admin/content", icon: PanelsTopLeft },
  { key: "account", href: "/admin/account", icon: UserCog },
];

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations("admin.nav");
  const pathname = usePathname();
  const active = (href: string) => (href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <ul className="space-y-0.5">
      {NAV.map(({ key, href, icon: Icon }) => (
        <li key={key}>
          <Link
            href={href}
            onClick={onNavigate}
            aria-current={active(href) ? "page" : undefined}
            className={cn(
              "flex min-h-10 items-center gap-3 rounded-md px-3 text-sm transition-colors",
              active(href) ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden />
            {t(key)}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function AdminShell({ userName, children }: { userName: string; children: ReactNode }) {
  const t = useTranslations("admin.nav");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  const logout = async () => {
    await api.post("/api/auth/logout").catch(() => undefined);
    window.location.assign(`/${document.documentElement.lang}/login`);
  };

  const footer = (
    <div className="space-y-1 border-t border-line pt-4">
      <Link href="/" target="_blank" className="flex min-h-10 items-center gap-3 rounded-md px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
        <ExternalLink className="size-4" aria-hidden /> {t("viewSite")}
      </Link>
      <button type="button" onClick={logout} className="flex min-h-10 w-full items-center gap-3 rounded-md px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
        <LogOut className="size-4" aria-hidden /> {t("logout")}
      </button>
      <p className="px-3 pt-2 font-mono text-xs text-muted-foreground">{userName}</p>
    </div>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-r border-line p-4 lg:flex">
        <Link href="/admin" className="flex min-h-11 items-center px-3">
          <Wordmark /> <span className="ml-2 font-mono text-xs text-muted-foreground">admin</span>
        </Link>
        <nav aria-label={t("label")} className="flex-1 overflow-y-auto">
          <NavList />
        </nav>
        {footer}
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-line bg-background/90 px-4 backdrop-blur md:px-8">
          <button type="button" className="inline-flex size-11 items-center justify-center rounded-md lg:hidden" aria-label={t("openMenu")} aria-expanded={open} onClick={() => setOpen(true)}>
            <Menu className="size-5" />
          </button>
          <span className="lg:hidden">
            <Wordmark />
          </span>
          <div className="ml-auto flex items-center gap-2">
            <LocaleSwitch />
            <ThemeSwitch />
          </div>
        </header>
        <main id="main" className="px-4 py-8 md:px-8 md:py-10">
          {children}
        </main>
      </div>

      <Sheet open={open} onOpenChange={setOpen} side="left" size="sm" title={<Wordmark />} footer={footer}>
        <nav aria-label={t("label")}>
          <NavList onNavigate={() => setOpen(false)} />
        </nav>
      </Sheet>
    </div>
  );
}

/** Standard admin page header. */
export function AdminHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="display text-4xl md:text-5xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
