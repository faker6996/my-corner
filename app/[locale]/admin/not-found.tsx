import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function AdminNotFound() {
  const t = await getTranslations("errors");
  return (
    <div className="py-24">
      <p className="eyebrow mb-4">404</p>
      <h1 className="display text-5xl">{t("notFoundTitle")}</h1>
      <Link href="/admin" className="link-draw mt-6 inline-flex min-h-10 items-center text-sm">
        ← Admin
      </Link>
    </div>
  );
}
