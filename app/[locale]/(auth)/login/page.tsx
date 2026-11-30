import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LoginForm } from "@/components/admin/auth-forms";
import { safeNextPath } from "@/lib/auth/redirect";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as "vi" | "en", namespace: "auth" });
  return { title: t("loginTitle") };
}

export default async function LoginPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string }> }) {
  const [{ locale }, { next }] = await Promise.all([params, searchParams]);
  setRequestLocale(locale as "vi" | "en");
  return <LoginForm next={safeNextPath(next, `/${locale}/admin`)} />;
}
