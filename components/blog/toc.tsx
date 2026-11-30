"use client";

import { useEffect, useState } from "react";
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
