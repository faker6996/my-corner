"use client";

import type { ReactNode } from "react";
import { NextIntlAdapter, ToastProvider, UnderverseConfigProvider } from "@underverse-ui/underverse";

/** Client-side providers: Underverse i18n bridge, the 6px radius used across the site, and toasts. */
export function Providers({ children, locale, messages }: { children: ReactNode; locale: string; messages: Record<string, unknown> }) {
  return (
    <NextIntlAdapter locale={locale} messages={messages}>
      <UnderverseConfigProvider config={{ borderMode: "md" }}>
        <ToastProvider position="bottom-right" maxToasts={4}>
          {children}
        </ToastProvider>
      </UnderverseConfigProvider>
    </NextIntlAdapter>
  );
}
