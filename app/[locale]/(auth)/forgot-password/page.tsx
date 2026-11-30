import { setRequestLocale } from "next-intl/server";
import { ForgotPasswordForm } from "@/components/admin/auth-forms";

export default async function ForgotPasswordPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale as "vi" | "en");
  return <ForgotPasswordForm />;
}
