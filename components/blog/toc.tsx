"use client";

import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import type { TocItem } from "@/lib/content/render";
import { cn } from "@/lib/utils";

/** Sticky table of contents that highlights the heading currently in view. */
export function TableOfContents({ items }: { items: TocItem[] }) {
  const t = useTranslations("blog");
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    const headings = items.map((item) => document.getElementById(item.id)).filter((el): el is HTMLElement => el !== null);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-96px 0px -70% 0px" },
    );
    headings.forEach((h) => observer.observe(h));
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav aria-label={t("toc")} className="sticky top-24">
      <p className="eyebrow mb-4">{t("toc")}</p>
      <ol className="space-y-1 border-l border-line">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              aria-current={active === item.id ? "location" : undefined}
              className={cn(
                "-ml-px block border-l py-1.5 text-sm leading-snug transition-colors",
                item.level === 3 ? "pl-7" : "pl-4",
                active === item.id ? "border-signal text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Collapsible table of contents shown above the article on narrow viewports. */
export function MobileTableOfContents({ items }: { items: TocItem[] }) {
  const t = useTranslations("blog");

  return (
    <details className="group mb-10 rounded-lg border border-line bg-card lg:hidden">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2.5 text-sm font-medium [&::-webkit-details-marker]:hidden">
        <span className="eyebrow text-foreground">{t("toc")}</span>
        <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <ol className="space-y-1 border-t border-line px-4 py-3">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              className={cn(
                "block py-1 text-sm leading-snug text-muted-foreground transition-colors hover:text-foreground",
                item.level === 3 && "pl-4",
              )}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ol>
    </details>
  );
}
