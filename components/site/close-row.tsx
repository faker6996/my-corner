"use client";

import { ArrowRight } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";

/** Closing call to action (close-type): heading, one line, one wide button. Hidden on the contact page itself. */
export function CloseRow({ label, title, line, cta }: { label: string; title: string; line: string; cta: string }) {
  const pathname = usePathname();
  if (pathname === "/contact") return null;
  return (
    <div className="wrap py-20 md:py-28">
      <p className="eyebrow mb-8 !text-background/60">
        <span className="text-signal">—</span> {label}
      </p>
      <div className="grid gap-6 md:grid-cols-12 md:items-end">
        <h2 className="display text-5xl md:col-span-8 md:text-7xl">{title}</h2>
        <p className="text-lg text-background/70 md:col-span-4">{line}</p>
      </div>
      <Link
        href="/contact"
        className="group mt-12 flex min-h-20 items-center justify-between rounded-md bg-signal px-6 text-[#141414] transition-[transform,filter] duration-200 hover:brightness-105 active:translate-y-px md:px-10"
      >
        <span className="display text-3xl md:text-4xl">{cta}</span>
        <ArrowRight className="size-7 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden />
      </Link>
    </div>
  );
}
