"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Globe, X } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Combobox,
  DateTimePicker,
  FileUpload,
  Input,
  MultiCombobox,
  SegmentedControl,
  Skeleton,
  Switch,
  Textarea,
  useToast,
} from "@underverse-ui/underverse";
import type { UEditorRef } from "@underverse-ui/underverse/ueditor";
import { api, ApiRequestError } from "@/lib/client/api";
import { uploadFile } from "@/lib/client/upload";
import type { Category, Locale, Paginated, Post, PostStatus, PostSummary, PostTranslation, Tag } from "@/lib/models";
import { cn } from "@/lib/utils";
import { LintPanel } from "./lint-panel";

const UEditor = dynamic(() => import("@underverse-ui/underverse/ueditor"), {
  ssr: false,
  loading: () => <Skeleton className="h-[520px] w-full" variant="rounded" />,
});

interface LocaleDraft {
  id: number | null;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  seoTitle: string;
  seoDescription: string;
}

interface SharedState {
  status: PostStatus;
  publishedAt: Date | undefined;
  coverImageUrl: string;
  categoryId: number | null;
  tagIds: number[];
  isFeatured: boolean;
  allowComments: boolean;
  translationOfId: number | null;
}

const emptyDraft = (): LocaleDraft => ({
  id: null,
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  seoTitle: "",
  seoDescription: "",
});

const toDraft = (post?: Post | null): LocaleDraft =>
  post
    ? {
        id: post.id,
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt ?? "",
        content: post.content,
        seoTitle: post.seoTitle ?? "",
        seoDescription: post.seoDescription ?? "",
      }
    : emptyDraft();

const hasContent = (d: LocaleDraft) => Boolean(d.id || d.title.trim() || d.content.replace(/<[^>]+>/g, "").trim());

export function PostEditor({
  post,
  pairedPost,
  translations = [],
  categories,
  tags,
  defaultLocale,
}: {
  post?: Post;
  pairedPost?: Post | null;
  translations?: PostTranslation[];
  categories: Category[];
  tags: Tag[];
  defaultLocale?: Locale;
}) {
  const t = useTranslations("admin.editor");
  const ts = useTranslations("admin.status");
  const siteLocale = useLocale() as Locale;
  const router = useRouter();
  const { addToast } = useToast();

  const initialTab: Locale = post?.locale ?? defaultLocale ?? (siteLocale === "en" ? "en" : "vi");
  const viInitial = post?.locale === "vi" ? post : pairedPost?.locale === "vi" ? pairedPost : null;
  const enInitial = post?.locale === "en" ? post : pairedPost?.locale === "en" ? pairedPost : null;
  const primary = post ?? viInitial ?? enInitial;

  const [activeTab, setActiveTab] = useState<Locale>(initialTab);
  const [drafts, setDrafts] = useState<Record<Locale, LocaleDraft>>(() => ({
    vi: toDraft(viInitial),
    en: toDraft(enInitial),
  }));
  const [shared, setShared] = useState<SharedState>(() => ({
    status: primary?.status ?? "draft",
    publishedAt: primary?.publishedAt ? new Date(primary.publishedAt) : undefined,
    coverImageUrl: primary?.coverImageUrl ?? "",
    categoryId: primary?.category?.id ?? null,
    tagIds: primary?.tags.map((tag) => tag.id) ?? [],
    isFeatured: primary?.isFeatured ?? false,
    allowComments: primary?.allowComments ?? true,
    translationOfId: translations.find((tr) => tr.locale !== initialTab)?.id ?? null,
  }));

  const [translationOptions, setTranslationOptions] = useState<PostSummary[]>([]);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const viEditorRef = useRef<UEditorRef>(null);
  const enEditorRef = useRef<UEditorRef>(null);

  const viActive = hasContent(drafts.vi);
  const enActive = hasContent(drafts.en);
  const bothActive = viActive && enActive;
  const current = drafts[activeTab];

  const setDraft = <K extends keyof LocaleDraft>(lang: Locale, key: K, value: LocaleDraft[K]) => {
    setDrafts((prev) => ({ ...prev, [lang]: { ...prev[lang], [key]: value } }));
    setDirty(true);
  };

  const setSharedField = <K extends keyof SharedState>(key: K, value: SharedState[K]) => {
    setShared((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  // Candidates for manually linking an existing post when only one tab is filled.
  useEffect(() => {
    if (bothActive) return;
    const other: Locale = activeTab === "vi" ? "en" : "vi";
    api
      .get<Paginated<PostSummary>>(`/api/admin/posts?locale=${other}&pageSize=100`)
      .then((result) => setTranslationOptions(result.items))
      .catch(() => setTranslationOptions([]));
  }, [activeTab, bothActive]);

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
        const [viPrep, enPrep] = await Promise.all([
          viActive ? viEditorRef.current?.prepareContentForSave({ throwOnError: true }) : Promise.resolve(undefined),
          enActive ? enEditorRef.current?.prepareContentForSave({ throwOnError: true }) : Promise.resolve(undefined),
        ]);

        const status = nextStatus ?? shared.status;
        const payload = {
          status,
          publishedAt: shared.publishedAt ? shared.publishedAt.toISOString() : null,
          coverImageUrl: shared.coverImageUrl || null,
          categoryId: shared.categoryId,
          tagIds: shared.tagIds,
          isFeatured: shared.isFeatured,
          allowComments: shared.allowComments,
          translationOfId: bothActive ? null : shared.translationOfId,
          vi: {
            ...drafts.vi,
            content: viPrep?.html ?? drafts.vi.content,
            excerpt: drafts.vi.excerpt || null,
            seoTitle: drafts.vi.seoTitle || null,
            seoDescription: drafts.vi.seoDescription || null,
          },
          en: {
            ...drafts.en,
            content: enPrep?.html ?? drafts.en.content,
            excerpt: drafts.en.excerpt || null,
            seoTitle: drafts.en.seoTitle || null,
            seoDescription: drafts.en.seoDescription || null,
          },
        };

        const saved = await api.post<{ vi: Post | null; en: Post | null }>("/api/admin/posts/bilingual", payload);
        const primarySaved = saved[activeTab] ?? saved.vi ?? saved.en;

        setDrafts({
          vi: saved.vi ? toDraft(saved.vi) : drafts.vi,
          en: saved.en ? toDraft(saved.en) : drafts.en,
        });
        if (primarySaved) {
          setShared((prev) => ({
            ...prev,
            status: primarySaved.status,
            publishedAt: primarySaved.publishedAt ? new Date(primarySaved.publishedAt) : undefined,
            coverImageUrl: primarySaved.coverImageUrl ?? "",
            categoryId: primarySaved.category?.id ?? null,
            tagIds: primarySaved.tags.map((tag) => tag.id),
            isFeatured: primarySaved.isFeatured,
            allowComments: primarySaved.allowComments,
          }));
        }
        setDirty(false);
        addToast({ type: "success", message: saved.vi && saved.en ? t("savedBilingual") : t("saved") });
        if (!post && primarySaved) router.replace(`/${siteLocale}/admin/posts/${primarySaved.id}`);
        else router.refresh();
      } catch (error) {
        if (error instanceof ApiRequestError) {
          const fieldErrs = error.fieldErrors();
          setErrors(fieldErrs);
          if (fieldErrs["vi.title"] && activeTab !== "vi") setActiveTab("vi");
          else if (fieldErrs["en.title"] && activeTab !== "en") setActiveTab("en");
          addToast({ type: "error", message: error.status === 422 ? t("checkFields") : error.message });
        } else {
          addToast({ type: "error", message: t("failed") });
        }
      } finally {
        setSaving(false);
      }
    },
    [activeTab, addToast, bothActive, drafts, enActive, post, router, shared, siteLocale, t, viActive],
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

  const statusOptions = useMemo(
    () => [
      { value: "draft", label: ts("draft") },
      { value: "published", label: ts("published") },
      { value: "scheduled", label: ts("scheduled") },
    ],
    [ts],
  );

  const categoryOptions = useMemo(() => categories.map((c) => ({ value: String(c.id), label: c.name })), [categories]);
  const tagOptions = useMemo(() => tags.map((tag) => ({ value: String(tag.id), label: tag.name })), [tags]);
  const translationSelectOptions = useMemo(
    () => translationOptions.map((p) => ({ value: String(p.id), label: p.title })),
    [translationOptions],
  );

  const titleError = errors[`${activeTab}.title`];
  const slugError = errors[`${activeTab}.slug`];

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_340px]">
      <div className="min-w-0 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl
            size="sm"
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as Locale)}
            items={[
              { value: "vi", label: `${t("tabVi")}${viActive ? " •" : ""}`, icon: Globe },
              { value: "en", label: `${t("tabEn")}${enActive ? " •" : ""}`, icon: Globe },
            ]}
          />
          <Badge size="sm" variant={bothActive ? "success" : "outline"}>
            {bothActive ? t("bilingualReady") : t("singleLang")}
          </Badge>
        </div>

        {!bothActive && <Alert variant="info" description={t("bilingualHint")} />}

        <div>
          <label htmlFor={`post-title-${activeTab}`} className="sr-only">
            {t("title")}
          </label>
          <textarea
            id={`post-title-${activeTab}`}
            value={current.title}
            onChange={(e) => setDraft(activeTab, "title", e.target.value.replace(/\n/g, ""))}
            placeholder={`${t("titlePlaceholder")} (${activeTab.toUpperCase()})`}
            rows={1}
            className="display field-sizing-content w-full resize-none bg-transparent text-4xl outline-none placeholder:text-muted-foreground/50 md:text-5xl"
          />
          {titleError && <p className="mt-1 text-sm text-destructive">{titleError}</p>}
        </div>

        <Textarea
          label={t("excerpt")}
          description={t("excerptHint")}
          value={current.excerpt}
          onChange={(e) => setDraft(activeTab, "excerpt", e.target.value)}
          rows={2}
          maxLength={400}
          counter
        />

        {/* Keep both editors mounted so switching VI <-> EN preserves cursor, undo history and pasted images. */}
        <div className={cn(activeTab !== "vi" && "hidden")}>
          <UEditor
            ref={viEditorRef}
            content={drafts.vi.content}
            onHtmlChange={(html) => setDraft("vi", "content", html)}
            outputDebounceMs={250}
            placeholder={`${t("contentPlaceholder")} (VI)`}
            uploadImage={uploadFile}
            uploadImageForSave={uploadFile}
            imageInsertMode="upload"
            showCharacterCount
            variant="full"
            minHeight={520}
            ariaLabel={`${t("content")} (VI)`}
          />
        </div>
        <div className={cn(activeTab !== "en" && "hidden")}>
          <UEditor
            ref={enEditorRef}
            content={drafts.en.content}
            onHtmlChange={(html) => setDraft("en", "content", html)}
            outputDebounceMs={250}
            placeholder={`${t("contentPlaceholder")} (EN)`}
            uploadImage={uploadFile}
            uploadImageForSave={uploadFile}
            imageInsertMode="upload"
            showCharacterCount
            variant="full"
            minHeight={520}
            ariaLabel={`${t("content")} (EN)`}
          />
        </div>
      </div>

      <aside className="space-y-6 xl:sticky xl:top-20 xl:self-start">
        <Card title={t("publishSection")} className="border-line bg-card" contentClassName="space-y-4">
          <div className="flex gap-2">
            <Button variant="primary" className="flex-1" loading={saving} onClick={() => save(shared.status === "draft" ? "published" : undefined)}>
              {shared.status === "draft" ? t("publish") : t("update")}
            </Button>
            {shared.status !== "draft" ? (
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

          <Combobox
            label={t("status")}
            options={statusOptions}
            value={shared.status}
            onChange={(val) => setSharedField("status", (val || "draft") as PostStatus)}
            enableSearch={false}
          />

          <DateTimePicker
            label={shared.status === "scheduled" ? t("publishAt") : t("publishedAt")}
            value={shared.publishedAt}
            onChange={(date) => setSharedField("publishedAt", date)}
            format="24"
            placeholder={t("selectDate")}
            doneLabel={t("done")}
            clearLabel={t("clearDate")}
          />
          {errors.publishedAt && <p className="text-xs text-destructive">{errors.publishedAt}</p>}

          <Input
            label={`${t("slug")} (${activeTab.toUpperCase()})`}
            value={current.slug}
            onChange={(e) => setDraft(activeTab, "slug", e.target.value.toLowerCase())}
            description={t("slugHint")}
            error={slugError}
            clearable
            onClear={() => setDraft(activeTab, "slug", "")}
          />

          {!bothActive && (
            <Combobox
              label={t("translationOf")}
              options={translationSelectOptions}
              value={shared.translationOfId ? String(shared.translationOfId) : undefined}
              onChange={(val) => setSharedField("translationOfId", val ? Number(val) : null)}
              placeholder={t("noTranslation")}
              helperText={t("translationHint")}
              allowClear
            />
          )}
        </Card>

        <Card title={t("cover")} className="border-line bg-card" contentClassName="space-y-3">
          {shared.coverImageUrl ? (
            <div className="relative overflow-hidden rounded-md border border-line">
              {/* eslint-disable-next-line @next/next/no-img-element -- preview of an uploaded or arbitrary cover URL */}
              <img src={shared.coverImageUrl} alt="" className="aspect-video w-full object-cover" />
              <Button
                type="button"
                variant="secondary"
                size="icon"
                onClick={() => setSharedField("coverImageUrl", "")}
                aria-label={t("removeCover")}
                className="absolute right-2 top-2"
                icon={X}
              />
            </div>
          ) : (
            <FileUpload
              variant="compact"
              size="sm"
              accept="image/*"
              maxSize={8}
              maxFiles={1}
              showFileList={false}
              dragDropText={t("dragDropCover")}
              browseText={t("browseCover")}
              supportedFormatsText={t("coverFormats")}
              uploadHandler={async (file) => {
                try {
                  const url = await uploadFile(file);
                  setSharedField("coverImageUrl", url);
                  return { id: url, file, name: file.name, size: file.size, type: file.type, url, status: "success" };
                } catch (error) {
                  addToast({ type: "error", message: error instanceof ApiRequestError ? error.message : t("uploadFailed") });
                  throw error;
                }
              }}
            />
          )}
          <Input
            value={shared.coverImageUrl}
            onChange={(e) => setSharedField("coverImageUrl", e.target.value)}
            placeholder="https://…"
            aria-label={t("coverUrl")}
            size="sm"
            clearable
            onClear={() => setSharedField("coverImageUrl", "")}
          />
        </Card>

        <Card title={t("taxonomySection")} className="border-line bg-card" contentClassName="space-y-4">
          <Combobox
            label={t("category")}
            options={categoryOptions}
            value={shared.categoryId ? String(shared.categoryId) : undefined}
            onChange={(val) => setSharedField("categoryId", val ? Number(val) : null)}
            placeholder={t("selectCategory")}
            allowClear
          />

          <MultiCombobox
            label={t("tags")}
            options={tagOptions}
            value={shared.tagIds.map(String)}
            onChange={(vals) => setSharedField("tagIds", vals.map(Number))}
            placeholder={t("selectTags")}
            searchPlaceholder={t("searchTags")}
            showTags
            showClear
            maxTagsVisible={6}
          />

          <Switch checked={shared.isFeatured} onCheckedChange={(v) => setSharedField("isFeatured", v)} label={t("featured")} />
          <Switch checked={shared.allowComments} onCheckedChange={(v) => setSharedField("allowComments", v)} label={t("allowComments")} />
        </Card>

        <LintPanel
          draft={{
            title: current.title,
            excerpt: current.excerpt || null,
            seoDescription: current.seoDescription || null,
            content: current.content,
            coverImageUrl: shared.coverImageUrl || null,
            locale: activeTab,
            hasTranslation: bothActive || shared.translationOfId !== null,
          }}
        />

        <Card title={t("seoSection", { locale: activeTab.toUpperCase() })} className="border-line bg-card" contentClassName="space-y-4">
          <Input
            label={t("seoTitle")}
            value={current.seoTitle}
            onChange={(e) => setDraft(activeTab, "seoTitle", e.target.value)}
            maxLength={255}
            counter
          />
          <Textarea
            label={t("seoDescription")}
            value={current.seoDescription}
            onChange={(e) => setDraft(activeTab, "seoDescription", e.target.value)}
            maxLength={320}
            rows={3}
            counter
          />
        </Card>
      </aside>
    </div>
  );
}
