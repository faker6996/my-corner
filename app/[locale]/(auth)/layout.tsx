import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/site/site-header";
import { Link } from "@/i18n/navigation";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col justify-between p-6 md:p-10">
        <Link href="/" className="inline-flex min-h-11 items-center self-start">
          <Wordmark />
        </Link>
        <div className="mx-auto w-full max-w-sm py-12">{children}</div>
        <span />
      </div>
      <div aria-hidden className="relative hidden overflow-hidden border-l border-line bg-muted lg:block">
        <p className="display absolute bottom-10 left-10 right-10 text-[9vw] leading-[0.85] text-foreground/7">admin</p>
      </div>
    </main>
  );
}
