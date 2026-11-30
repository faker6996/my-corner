"use client";

import { useEffect, useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Badge, Button, Card, Combobox, Skeleton, Textarea } from "@underverse-ui/underverse";
import { api } from "@/lib/client/api";
import type { Category, Paginated, Submission, SubmissionStatus } from "@/lib/models";
import { ConfirmButton } from "./confirm-button";
import { FilterTabs } from "./moderation";
import { useAdminList } from "./use-admin-list";

type Detail = Submission & { previewHtml: string };

const STATUS_VARIANT: Record<SubmissionStatus, "warning" | "success" | "outline" | "danger"> = {
  pending: "warning",
  approved: "success",
  rejected: "outline",
  spam: "danger",
};

/** Review queue for guest articles: preview, approve (publishes immediately), reject with a note, or mark spam. */
export function SubmissionsReview() {
  const t = useTranslations("admin.submissions");
  const tc = useTranslations("admin.common");
  const format = useFormatter();
  const locale = useLocale();
  const [status, setStatus] = useState<SubmissionStatus | undefined>("pending");
  const { data, mutate } = useAdminList<Paginated<Submission>>(`/api/admin/submissions${status ? `?status=${status}` : ""}`);
  const [openId, setOpenId] = useState<number | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    api
      .get<Category[]>("/api/admin/categories")
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  const toggle = async (id: number) => {
    setRejecting(false);
    setNote("");
    setCategoryId(null);
    if (openId === id) {
      setOpenId(null);
      setDetail(null);
      return;
    }
    setOpenId(id);
    setDetail(null);
    setDetail(await api.get<Detail>(`/api/admin/submissions/${id}`).catch(() => null));
  };

  const review = async (id: number, body: Record<string, unknown>, message: string) => {
    const done = await mutate(() => api.patch(`/api/admin/submissions/${id}`, body), message);
    if (done) {
      setOpenId(null);
      setDetail(null);
    }
  };

  return (
    <>
      <FilterTabs
        value={status}
        onChange={setStatus}
        options={[
          { value: "pending", label: t("pending") },
          { value: "approved", label: t("approved") },
          { value: "rejected", label: t("rejected") },
          { value: "spam", label: t("spam") },
          { value: undefined, label: tc("all") },
        ]}
      />
      {data && data.items.length === 0 && <p className="rounded-lg border border-dashed border-line-strong p-10 text-center text-muted-foreground">{t("empty")}</p>}
      <ul className="space-y-3">
        {data?.items.map((s) => (
          <li key={s.id}>
            <Card className="border-line bg-card" contentClassName="p-0">
              <button type="button" onClick={() => void toggle(s.id)} aria-expanded={openId === s.id} className="flex w-full flex-col gap-1 p-5 text-left hover:bg-muted/60">
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span className="font-medium">{s.authorName}</span>
                  <span className="font-mono text-xs text-muted-foreground">{s.authorEmail}</span>
                  <Badge variant="outline" size="sm">
                    {s.locale.toUpperCase()}
                  </Badge>
                  <Badge variant={STATUS_VARIANT[s.status]} size="sm">
                    {t(s.status)}
                  </Badge>
                  <span className="eyebrow ml-auto">{format.dateTime(new Date(s.createdAt), { dateStyle: "medium", timeStyle: "short" })}</span>
                </span>
                <span className="text-lg font-medium">{s.title}</span>
                {s.excerpt && <span className="line-clamp-2 text-sm text-muted-foreground">{s.excerpt}</span>}
              </button>

              {openId === s.id && (
                <div className="border-t border-line p-5">
                  {!detail ? (
                    <Skeleton className="h-64 w-full" variant="rounded" />
                  ) : (
                    <>
                      {/* previewHtml comes from renderArticle() on the server (sanitised twice). */}
                      <div className="prose-article max-h-[60vh] overflow-y-auto rounded-md border border-line p-5" dangerouslySetInnerHTML={{ __html: detail.previewHtml }} />
                      {detail.reviewNote && (
                        <p className="mt-4 text-sm text-muted-foreground">
                          {t("noteLabel")}: {detail.reviewNote}
                        </p>
                      )}
                      {detail.postSlug && (
                        <a href={`/${detail.locale}/blog/${detail.postSlug}`} target="_blank" className="link-draw mt-4 inline-flex min-h-11 items-center text-sm">
                          {t("viewPost")}
                        </a>
                      )}

                      {detail.status === "pending" && !rejecting && (
                        <div className="mt-5 flex flex-wrap items-end gap-3 border-t border-line pt-5">
                          <div className="w-64">
                            <Combobox
                              label={t("category")}
                              options={categories.map((c) => ({ value: String(c.id), label: c.name }))}
                              value={categoryId ? String(categoryId) : undefined}
                              onChange={(value) => setCategoryId(value ? Number(value) : null)}
                              placeholder={t("noCategory")}
                              allowClear
                            />
                          </div>
                          <Button variant="primary" onClick={() => void review(s.id, { action: "approve", categoryId }, t("approvedToast"))}>
                            {t("approve")}
                          </Button>
                          <Button variant="outline" onClick={() => setRejecting(true)}>
                            {t("reject")}
                          </Button>
                          <Button variant="ghost" onClick={() => void review(s.id, { action: "spam" }, t("spamToast"))}>
                            {t("markSpam")}
                          </Button>
                        </div>
                      )}

                      {detail.status === "pending" && rejecting && (
                        <div className="mt-5 space-y-3 border-t border-line pt-5">
                          <Textarea label={t("rejectNote")} description={t("rejectNoteHint")} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} rows={3} />
                          <div className="flex gap-2">
                            <Button variant="primary" onClick={() => void review(s.id, { action: "reject", note }, t("rejectedToast"))}>
                              {t("confirmReject")}
                            </Button>
                            <Button variant="ghost" onClick={() => setRejecting(false)}>
                              {tc("cancel")}
                            </Button>
                          </div>
                        </div>
                      )}

                      <div className="mt-4 flex justify-end">
                        <ConfirmButton
                          label={tc("delete")}
                          title={t("deleteTitle")}
                          onConfirm={() =>
                            mutate(() => api.delete(`/api/admin/submissions/${s.id}`), tc("deleted")).then(() => {
                              setOpenId(null);
                              setDetail(null);
                            })
                          }
                        />
                      </div>
                    </>
                  )}
                </div>
              )}
            </Card>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm text-muted-foreground">{t("publicHint", { url: `/${locale}/write` })}</p>
    </>
  );
}
