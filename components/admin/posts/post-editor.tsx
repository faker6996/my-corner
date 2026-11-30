"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ImagePlus, X } from "lucide-react";
import { Button, Input, Switch, Textarea, useToast } from "@underverse-ui/underverse";
import type { UEditorRef } from "@underverse-ui/underverse/ueditor";
import { api, ApiRequestError } from "@/lib/client/api";
import { uploadFile } from "@/lib/client/upload";
import type { Category, Paginated, Post, PostStatus, PostSummary, PostTranslation, Tag } from "@/lib/models";
import { cn } from "@/lib/utils";
import { LintPanel } from "./lint-panel";

const UEditor = dynamic(() => import("@underverse-ui/underverse/ueditor"), {
  ssr: false,
  loading: () => <div className="h-[520px] animate-pulse rounded-lg border border-line bg-muted" />,
});

interface FormState {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  locale: "vi" | "en";
  categoryId: number | null;
  tagIds: number[];
  status: PostStatus;
  isFeatured: boolean;
  allowComments: boolean;
  seoTitle: string;
  seoDescription: string;
  publishedAt: string; // datetime-local value
  translationOfId: number | null;
}

const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

function initialState(post?: Post, translations: PostTranslation[] = []): FormState {
  return {
    title: post?.title ?? "",
    slug: post?.slug ?? "",
    excerpt: post?.excerpt ?? "",
    content: post?.content ?? "",
    coverImageUrl: post?.coverImageUrl ?? "",
    locale: post?.locale ?? "vi",
    categoryId: post?.category?.id ?? null,
    tagIds: post?.tags.map((t) => t.id) ?? [],
    status: post?.status ?? "draft",
    isFeatured: post?.isFeatured ?? false,
    allowComments: post?.allowComments ?? true,
    seoTitle: post?.seoTitle ?? "",
    seoDescription: post?.seoDescription ?? "",
    publishedAt: toLocalInput(post?.publishedAt ?? null),
    translationOfId: translations.find((t) => t.locale !== (post?.locale ?? "vi"))?.id ?? null,
  };
}

const fieldClass = "h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus:border-foreground";

export function PostEditor({
  post,
  translations = [],
  categories,
  tags,
}: {
  post?: Post;
  translations?: PostTranslation[];
  categories: Category[];
  tags: Tag[];
}) {
  const t = useTranslations("admin.editor");
  const ts = useTranslations("admin.status");
  const locale = useLocale();
  const router = useRouter();
  const { addToast } = useToast();
  const editorRef = useRef<UEditorRef>(null);
  const [form, setForm] = useState<FormState>(() => initialState(post, translations));
  const [translationOptions, setTranslationOptions] = useState<PostSummary[]>([]);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploadingCover, setUploadingCover] = useState(false);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
  };

  // Candidates for the translation link: posts written in the other language.
  useEffect(() => {
    const other = form.locale === "vi" ? "en" : "vi";
    api
      .get<Paginated<PostSummary>>(`/api/admin/posts?locale=${other}&pageSize=100`)
      .then((result) => setTranslationOptions(result.items))
      .catch(() => setTranslationOptions([]));
  }, [form.locale]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = useCallback(
    async (nextStatus?: PostStatus) => {
      setSaving(true);
      setErrors({});
      try {
        // Upload any pasted/base64 images before persisting the HTML.
        const prepared = await editorRef.current?.prepareContentForSave({ throwOnError: true });
        const content = prepared?.html ?? form.content;
        const status = nextStatus ?? form.status;
        const payload = {
          ...form,
          content,
          status,
          excerpt: form.excerpt || null,
          coverImageUrl: form.coverImageUrl || null,
          seoTitle: form.seoTitle || null,
          seoDescription: form.seoDescription || null,
          publishedAt: form.publishedAt ? new Date(form.publishedAt).toISOString() : null,
        };
        const saved = post ? await api.put<Post>(`/api/admin/posts/${post.id}`, payload) : await api.post<Post>("/api/admin/posts", payload);
        setForm((current) => ({ ...initialState(saved), translationOfId: current.translationOfId }));
        setDirty(false);
        addToast({ type: "success", message: t("saved") });
        if (!post) router.replace(`/${locale}/admin/posts/${saved.id}`);
        else router.refresh();
      } catch (error) {
        if (error instanceof ApiRequestError) {
          setErrors(error.fieldErrors());
          addToast({ type: "error", message: error.status === 422 ? t("checkFields") : error.message });
        } else {
          addToast({ type: "error", message: t("failed") });
        }
      } finally {
        setSaving(false);
      }
    },
    [form, post, router, locale, addToast, t],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save]);

  const onCoverChange = async (file: File | undefined) => {
    if (!file) return;
    setUploadingCover(true);
    try {
      set("coverImageUrl", await uploadFile(file));
    } catch (error) {
      addToast({ type: "error", message: error instanceof ApiRequestError ? error.message : t("uploadFailed") });
    } finally {
      setUploadingCover(false);
    }
  };

  const toggleTag = (id: number) => set("tagIds", form.tagIds.includes(id) ? form.tagIds.filter((x) => x !== id) : [...form.tagIds, id]);

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_320px]">
      <div className="min-w-0 space-y-6">
        <div>
          <label htmlFor="post-title" className="sr-only">
            {t("title")}
          </label>
          <textarea
            id="post-title"
            value={form.title}
            onChange={(e) => set("title", e.target.value.replace(/\n/g, ""))}
            placeholder={t("titlePlaceholder")}
            rows={1}
            className="display field-sizing-content w-full resize-none bg-transparent text-5xl outline-none placeholder:text-muted-foreground/50"
          />
          {errors.title && <p className="mt-1 text-sm text-destructive">{errors.title}</p>}
        </div>

        <Textarea label={t("excerpt")} description={t("excerptHint")} value={form.excerpt} onChange={(e) => set("excerpt", e.target.value)} rows={2} maxLength={400} />

        <UEditor
          ref={editorRef}
          content={form.content}
          onHtmlChange={(html) => set("content", html)}
          outputDebounceMs={250}
          placeholder={t("contentPlaceholder")}
          uploadImage={uploadFile}
          uploadImageForSave={uploadFile}
          imageInsertMode="upload"
          showCharacterCount
          variant="full"
          minHeight={520}
          ariaLabel={t("content")}
        />
      </div>

      <aside className="space-y-6 xl:sticky xl:top-20 xl:self-start">
        <div className="space-y-4 rounded-lg border border-line bg-card p-5">
          <div className="flex gap-2">
            <Button variant="primary" className="flex-1" loading={saving} onClick={() => save(form.status === "draft" ? "published" : undefined)}>
              {form.status === "draft" ? t("publish") : t("update")}
            </Button>
            {form.status !== "draft" ? (
              <Button variant="outline" disabled={saving} onClick={() => save("draft")}>
                {t("unpublish")}
              </Button>
            ) : (
              <Button variant="outline" disabled={saving} onClick={() => save()}>
                {t("saveDraft")}
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {dirty ? t("unsaved") : t("allSaved")} · {t("shortcut")}
          </p>

          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">{t("status")}</span>
            <select className={fieldClass} value={form.status} onChange={(e) => set("status", e.target.value as PostStatus)}>
              {(["draft", "published", "scheduled"] as const).map((s) => (
                <option key={s} value={s}>
                  {ts(s)}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">{form.status === "scheduled" ? t("publishAt") : t("publishedAt")}</span>
            <input type="datetime-local" className={fieldClass} value={form.publishedAt} onChange={(e) => set("publishedAt", e.target.value)} />
            {errors.publishedAt && <span className="text-destructive">{errors.publishedAt}</span>}
          </label>

          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">{t("language")}</span>
            <select className={fieldClass} value={form.locale} onChange={(e) => set("locale", e.target.value as "vi" | "en")}>
              <option value="vi">Tiếng Việt</option>
              <option value="en">English</option>
            </select>
          </label>

          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">{t("translationOf")}</span>
            <select
              className={fieldClass}
              value={form.translationOfId ?? ""}
              onChange={(e) => set("translationOfId", e.target.value ? Number(e.target.value) : null)}
            >
              <option value="">{t("noTranslation")}</option>
              {translationOptions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
            <span className="block text-xs text-muted-foreground">{t("translationHint")}</span>
          </label>

          <Input label={t("slug")} value={form.slug} onChange={(e) => set("slug", e.target.value.toLowerCase())} description={t("slugHint")} error={errors.slug} />
        </div>

        <div className="space-y-3 rounded-lg border border-line bg-card p-5">
          <p className="text-sm font-medium">{t("cover")}</p>
          {form.coverImageUrl ? (
            <div className="relative overflow-hidden rounded-md border border-line">
              {/* eslint-disable-next-line @next/next/no-img-element -- preview of an arbitrary URL */}
              <img src={form.coverImageUrl} alt="" className="aspect-video w-full object-cover" />
              <button
                type="button"
                onClick={() => set("coverImageUrl", "")}
                aria-label={t("removeCover")}
                className="absolute right-2 top-2 inline-flex size-9 items-center justify-center rounded-md bg-background/90 hover:bg-background"
              >
                <X className="size-4" />
              </button>
            </div>
          ) : (
            <label className={cn("flex aspect-video cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed border-line-strong text-sm text-muted-foreground hover:border-foreground", uploadingCover && "opacity-60")}>
              <ImagePlus className="size-5" aria-hidden />
              {uploadingCover ? t("uploading") : t("uploadCover")}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => onCoverChange(e.target.files?.[0])} disabled={uploadingCover} />
            </label>
          )}
          <Input value={form.coverImageUrl} onChange={(e) => set("coverImageUrl", e.target.value)} placeholder="https://…" aria-label={t("coverUrl")} size="sm" />
        </div>

        <div className="space-y-4 rounded-lg border border-line bg-card p-5">
          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">{t("category")}</span>
            <select className={fieldClass} value={form.categoryId ?? ""} onChange={(e) => set("categoryId", e.target.value ? Number(e.target.value) : null)}>
              <option value="">{t("noCategory")}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">{t("tags")}</legend>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => {
                const on = form.tagIds.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleTag(tag.id)}
                    className={cn("min-h-8 rounded-full border px-2.5 font-mono text-xs", on ? "border-foreground bg-foreground text-background" : "border-line text-muted-foreground hover:border-line-strong")}
                  >
                    {tag.name}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <Switch checked={form.isFeatured} onCheckedChange={(v) => set("isFeatured", v)} label={t("featured")} />
          <Switch checked={form.allowComments} onCheckedChange={(v) => set("allowComments", v)} label={t("allowComments")} />
        </div>

        <LintPanel
          draft={{
            title: form.title,
            excerpt: form.excerpt || null,
            seoDescription: form.seoDescription || null,
            content: form.content,
            coverImageUrl: form.coverImageUrl || null,
            locale: form.locale,
            hasTranslation: form.translationOfId !== null,
          }}
        />

        <div className="space-y-4 rounded-lg border border-line bg-card p-5">
          <p className="text-sm font-medium">SEO</p>
          <Input label={t("seoTitle")} value={form.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} maxLength={255} counter />
          <Textarea label={t("seoDescription")} value={form.seoDescription} onChange={(e) => set("seoDescription", e.target.value)} maxLength={320} rows={3} counter />
        </div>
      </aside>
    </div>
  );
}
