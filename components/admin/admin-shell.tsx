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
  PenLine,
  Tags,
  UserCog,
  type LucideIcon,
} from "lucide-react";
import { Button, Sheet, UnderverseConfigProvider } from "@underverse-ui/underverse";
import { Wordmark } from "@/components/ui/logo";
import { LocaleSwitch } from "@/components/ui/locale-switch";
import { ThemeSwitch } from "@/components/ui/theme-switch";
import { Link, usePathname } from "@/i18n/navigation";
import { api } from "@/lib/client/api";
import { cn } from "@/lib/utils";

type NavKey = "dashboard" | "posts" | "submissions" | "taxonomy" | "comments" | "messages" | "projects" | "docs" | "content" | "account";

const NAV: { key: NavKey; href: string; icon: LucideIcon }[] = [
  { key: "dashboard", href: "/admin", icon: LayoutDashboard },
  { key: "posts", href: "/admin/posts", icon: FileText },
  { key: "submissions", href: "/admin/submissions", icon: PenLine },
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
              "flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors",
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
      <Link href="/" target="_blank" className="flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
        <ExternalLink className="size-4" aria-hidden /> {t("viewSite")}
      </Link>
      <Button type="button" variant="ghost" icon={LogOut} onClick={logout} fullWidth className="justify-start px-3 font-normal text-muted-foreground hover:text-foreground">
        {t("logout")}
      </Button>
      <p className="px-3 pt-2 font-mono text-xs text-muted-foreground">{userName}</p>
    </div>
  );

  return (
    <UnderverseConfigProvider config={{ borderMode: "smooth" }}>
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
            <Button type="button" variant="ghost" size="icon" icon={Menu} className="lg:hidden" aria-label={t("openMenu")} aria-expanded={open} onClick={() => setOpen(true)} />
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
    </UnderverseConfigProvider>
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
