import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LoginForm } from "@/components/admin/auth-forms";
import { redirect } from "next/navigation";
import { safeNextPath } from "@/lib/auth/redirect";
import { getSession } from "@/lib/auth/session";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as "vi" | "en", namespace: "auth" });
  return { title: t("loginTitle") };
}

export default async function LoginPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string }> }) {
  const [{ locale }, { next }] = await Promise.all([params, searchParams]);
  setRequestLocale(locale as "vi" | "en");
  const target = safeNextPath(next, `/${locale}/admin`);
  // Already signed in (e.g. another tab renewed the session while this one was redirected here).
  if (await getSession()) redirect(target);
  return <LoginForm next={target} />;
}
