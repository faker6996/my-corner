import { setRequestLocale } from "next-intl/server";
import { ResetPasswordForm } from "@/components/admin/auth-forms";

export default async function ResetPasswordPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ token?: string }> }) {
  const [{ locale }, { token }] = await Promise.all([params, searchParams]);
  setRequestLocale(locale as "vi" | "en");
  return <ResetPasswordForm token={token ?? ""} />;
}
