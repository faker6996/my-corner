"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button, Input, Textarea, useToast } from "@underverse-ui/underverse";
import { api, ApiRequestError } from "@/lib/client/api";
import { uploadFile } from "@/lib/client/upload";
import type { ContactInfo, Experience, Profile, SettingKey, Skills } from "@/lib/models/settings";
import { cn } from "@/lib/utils";

type Locale = "vi" | "en";

/** Load + save one settings key for a locale. */
function useSetting<T>(key: SettingKey, locale: Locale) {
  const t = useTranslations("admin.common");
  const { addToast } = useToast();
  const [value, setValue] = useState<T | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setValue(null);
    api.get<T>(`/api/admin/settings/${key}?locale=${locale}`).then(setValue).catch(() => addToast({ type: "error", message: t("loadFailed") }));
  }, [key, locale, addToast, t]);

  const save = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!value) return;
    setSaving(true);
    try {
      setValue(await api.put<T>(`/api/admin/settings/${key}?locale=${locale}`, value));
      addToast({ type: "success", message: t("saved") });
    } catch (error) {
      const detail = error instanceof ApiRequestError ? error.body.details?.map((d) => `${d.path}: ${d.message}`).join("; ") : undefined;
      addToast({ type: "error", message: detail || t("failed") });
    } finally {
      setSaving(false);
    }
  };

  return { value, setValue, save, saving };
}

function Card({ title, hint, children, onSubmit, saving }: { title: string; hint?: string; children: ReactNode; onSubmit: (e: FormEvent) => void; saving: boolean }) {
  const t = useTranslations("admin.common");
  return (
    <form onSubmit={onSubmit} className="rounded-lg border border-line bg-card">
      <div className="border-b border-line px-5 py-4">
        <h2 className="text-lg font-medium">{title}</h2>
        {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      </div>
      <div className="space-y-4 p-5">{children}</div>
      <div className="flex justify-end border-t border-line px-5 py-3">
        <Button type="submit" variant="primary" loading={saving}>
          {t("save")}
        </Button>
      </div>
    </form>
  );
}

const iconButton = "inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30";

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function ProfileCard({ locale }: { locale: Locale }) {
  const t = useTranslations("admin.content");
  const { value, setValue, save, saving } = useSetting<Profile>("profile", locale);
  if (!value) return <div className="h-96 animate-pulse rounded-lg border border-line bg-muted" />;
  const set = (key: keyof Profile, v: string) => setValue({ ...value, [key]: v });
  return (
    <Card title={t("profile")} hint={t("profileHint")} onSubmit={save} saving={saving}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label={t("name")} value={value.name} onChange={(e) => set("name", e.target.value)} maxLength={100} />
        <Input label={t("location")} value={value.location} onChange={(e) => set("location", e.target.value)} maxLength={100} />
      </div>
      <Input label={t("headline")} value={value.headline} onChange={(e) => set("headline", e.target.value)} maxLength={160} counter description={t("headlineHint")} />
      <Textarea label={t("intro")} value={value.intro} onChange={(e) => set("intro", e.target.value)} maxLength={600} rows={3} counter description={t("introHint")} />
      <Textarea label={t("bio")} value={value.bio} onChange={(e) => set("bio", e.target.value)} maxLength={6000} rows={10} description={t("bioHint")} />
      <Input label={t("availability")} value={value.availability} onChange={(e) => set("availability", e.target.value)} maxLength={160} description={t("availabilityHint")} />
    </Card>
  );
}

function SkillsCard({ locale }: { locale: Locale }) {
  const t = useTranslations("admin.content");
  const { value, setValue, save, saving } = useSetting<Skills>("skills", locale);
  if (!value) return <div className="h-64 animate-pulse rounded-lg border border-line bg-muted" />;
  const groups = value.groups;
  const update = (next: Skills["groups"]) => setValue({ groups: next });
  return (
    <Card title={t("skills")} hint={t("skillsHint")} onSubmit={save} saving={saving}>
      {groups.map((group, i) => (
        <div key={i} className="grid gap-3 rounded-md border border-line p-3 sm:grid-cols-[200px_1fr_auto]">
          <Input aria-label={t("groupTitle")} placeholder={t("groupTitle")} value={group.title} onChange={(e) => update(groups.map((g, j) => (j === i ? { ...g, title: e.target.value } : g)))} />
          <Input
            aria-label={t("groupItems")}
            placeholder="React, TypeScript, PostgreSQL"
            value={group.items.join(", ")}
            onChange={(e) => update(groups.map((g, j) => (j === i ? { ...g, items: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) } : g)))}
          />
          <div className="flex">
            <button type="button" className={iconButton} onClick={() => update(move(groups, i, i - 1))} disabled={i === 0} aria-label={t("moveUp")}>
              <ArrowUp className="size-4" />
            </button>
            <button type="button" className={iconButton} onClick={() => update(groups.filter((_, j) => j !== i))} aria-label={t("remove")}>
              <Trash2 className="size-4" />
            </button>
          </div>
        </div>
      ))}
      <Button type="button" variant="ghost" icon={Plus} onClick={() => update([...groups, { title: "", items: [] }])}>
        {t("addGroup")}
      </Button>
    </Card>
  );
}

function ExperienceCard({ locale }: { locale: Locale }) {
  const t = useTranslations("admin.content");
  const { value, setValue, save, saving } = useSetting<Experience>("experience", locale);
  if (!value) return <div className="h-64 animate-pulse rounded-lg border border-line bg-muted" />;
  const items = value.items;
  const update = (next: Experience["items"]) => setValue({ items: next });
  const patch = (i: number, key: keyof Experience["items"][number], v: string) => update(items.map((item, j) => (j === i ? { ...item, [key]: v } : item)));
  return (
    <Card title={t("experience")} hint={t("experienceHint")} onSubmit={save} saving={saving}>
      {items.map((item, i) => (
        <div key={i} className="space-y-3 rounded-md border border-line p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Input label={t("period")} placeholder="2023 — nay" value={item.period} onChange={(e) => patch(i, "period", e.target.value)} />
            <Input label={t("role")} value={item.role} onChange={(e) => patch(i, "role", e.target.value)} />
            <Input label={t("company")} value={item.company} onChange={(e) => patch(i, "company", e.target.value)} />
          </div>
          <Input label={t("companyUrl")} value={item.url} onChange={(e) => patch(i, "url", e.target.value)} placeholder="https://" />
          <Textarea label={t("roleDescription")} value={item.description} onChange={(e) => patch(i, "description", e.target.value)} rows={3} maxLength={800} />
          <div className="flex justify-end">
            <button type="button" className={iconButton} onClick={() => update(move(items, i, i - 1))} disabled={i === 0} aria-label={t("moveUp")}>
              <ArrowUp className="size-4" />
            </button>
            <button type="button" className={iconButton} onClick={() => update(move(items, i, i + 1))} disabled={i === items.length - 1} aria-label={t("moveDown")}>
              <ArrowDown className="size-4" />
            </button>
            <button type="button" className={iconButton} onClick={() => update(items.filter((_, j) => j !== i))} aria-label={t("remove")}>
              <Trash2 className="size-4" />
            </button>
          </div>
        </div>
      ))}
      <Button type="button" variant="ghost" icon={Plus} onClick={() => update([...items, { period: "", role: "", company: "", url: "", description: "" }])}>
        {t("addExperience")}
      </Button>
    </Card>
  );
}

function ContactCard() {
  const t = useTranslations("admin.content");
  const { addToast } = useToast();
  const { value, setValue, save, saving } = useSetting<ContactInfo>("contact", "vi");
  if (!value) return <div className="h-64 animate-pulse rounded-lg border border-line bg-muted" />;

  const upload = async (key: "avatarUrl" | "cvUrl", file?: File) => {
    if (!file) return;
    try {
      setValue({ ...value, [key]: await uploadFile(file) });
    } catch (error) {
      addToast({ type: "error", message: error instanceof ApiRequestError ? error.message : t("uploadFailed") });
    }
  };

  return (
    <Card title={t("contact")} hint={t("contactHint")} onSubmit={save} saving={saving}>
      <Input label={t("email")} type="email" value={value.email} onChange={(e) => setValue({ ...value, email: e.target.value })} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Input label={t("avatar")} value={value.avatarUrl} onChange={(e) => setValue({ ...value, avatarUrl: e.target.value })} />
          <label className="link-draw inline-flex min-h-9 cursor-pointer items-center text-sm text-muted-foreground">
            {t("uploadImage")}
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => upload("avatarUrl", e.target.files?.[0])} />
          </label>
        </div>
        <div className="space-y-2">
          <Input label={t("cv")} value={value.cvUrl} onChange={(e) => setValue({ ...value, cvUrl: e.target.value })} />
          <label className="link-draw inline-flex min-h-9 cursor-pointer items-center text-sm text-muted-foreground">
            {t("uploadPdf")}
            <input type="file" accept="application/pdf" className="sr-only" onChange={(e) => upload("cvUrl", e.target.files?.[0])} />
          </label>
        </div>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("socials")}</legend>
        {value.socials.map((social, i) => (
          <div key={i} className="grid grid-cols-[140px_1fr_auto] gap-2">
            <Input aria-label={t("socialLabel")} placeholder="LinkedIn" value={social.label} onChange={(e) => setValue({ ...value, socials: value.socials.map((s, j) => (j === i ? { ...s, label: e.target.value } : s)) })} />
            <Input aria-label="URL" placeholder="https://" value={social.url} onChange={(e) => setValue({ ...value, socials: value.socials.map((s, j) => (j === i ? { ...s, url: e.target.value } : s)) })} />
            <button type="button" className={iconButton} onClick={() => setValue({ ...value, socials: value.socials.filter((_, j) => j !== i) })} aria-label={t("remove")}>
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
        <Button type="button" variant="ghost" icon={Plus} onClick={() => setValue({ ...value, socials: [...value.socials, { label: "", url: "" }] })}>
          {t("addSocial")}
        </Button>
      </fieldset>
    </Card>
  );
}

export function ContentEditor() {
  const t = useTranslations("admin.content");
  const [locale, setLocale] = useState<Locale>("vi");
  return (
    <div className="space-y-8">
      <ContactCard />
      <div>
        <div role="tablist" aria-label={t("language")} className="mb-6 inline-flex rounded-md border border-line p-1">
          {(["vi", "en"] as const).map((code) => (
            <button
              key={code}
              type="button"
              role="tab"
              aria-selected={locale === code}
              onClick={() => setLocale(code)}
              className={cn("min-h-9 rounded px-4 text-sm", locale === code ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
            >
              {code === "vi" ? "Tiếng Việt" : "English"}
            </button>
          ))}
        </div>
        <div className="space-y-8">
          <ProfileCard key={`p-${locale}`} locale={locale} />
          <SkillsCard key={`s-${locale}`} locale={locale} />
          <ExperienceCard key={`e-${locale}`} locale={locale} />
        </div>
      </div>
    </div>
  );
}
