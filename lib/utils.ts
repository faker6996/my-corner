import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const dateFormatters = new Map<string, Intl.DateTimeFormat>();

/** Locale-aware date, e.g. "30 thg 11, 2026" / "Nov 30, 2026". */
export function formatDate(value: string | Date, locale: string, options: Intl.DateTimeFormatOptions = { dateStyle: "medium" }): string {
  const key = `${locale}:${JSON.stringify(options)}`;
  let formatter = dateFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-US", options);
    dateFormatters.set(key, formatter);
  }
  return formatter.format(new Date(value));
}

export function formatNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US", { notation: value >= 10_000 ? "compact" : "standard" }).format(value);
}
