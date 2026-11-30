"use client";

import { useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Badge, Button, Card, SegmentedControl } from "@underverse-ui/underverse";
import { api } from "@/lib/client/api";
import type { AdminComment, CommentStatus, ContactMessage, MessageStatus, Paginated } from "@/lib/models";
import { cn } from "@/lib/utils";
import { ConfirmButton } from "./confirm-button";
import { useAdminList } from "./use-admin-list";

export function FilterTabs<S extends string>({ value, options, onChange }: { value: S | undefined; options: { value: S | undefined; label: string }[]; onChange: (v: S | undefined) => void }) {
  return (
    <div className="mb-6">
      <SegmentedControl
        size="sm"
        value={value ?? "__all__"}
        onValueChange={(next) => onChange(next === "__all__" ? undefined : (next as S))}
        items={options.map((o) => ({ value: o.value ?? "__all__", label: o.label }))}
      />
    </div>
  );
}

export function CommentsModeration() {
  const t = useTranslations("admin.comments");
  const tc = useTranslations("admin.common");
  const format = useFormatter();
  const locale = useLocale();
  const [status, setStatus] = useState<CommentStatus | undefined>(undefined);
  const { data, mutate } = useAdminList<Paginated<AdminComment>>(`/api/admin/comments${status ? `?status=${status}` : ""}`);

  const setCommentStatus = (id: number, next: CommentStatus) => mutate(() => api.patch(`/api/admin/comments/${id}`, { status: next }));
  const variant: Record<CommentStatus, "success" | "outline" | "danger"> = { visible: "success", hidden: "outline", spam: "danger" };

  return (
    <>
      <FilterTabs
        value={status}
        onChange={setStatus}
        options={[
          { value: undefined, label: tc("all") },
          { value: "visible", label: t("visible") },
          { value: "hidden", label: t("hidden") },
          { value: "spam", label: t("spam") },
        ]}
      />
      {data && data.items.length === 0 && <p className="rounded-lg border border-dashed border-line-strong p-10 text-center text-muted-foreground">{t("empty")}</p>}
      <ul className="space-y-3">
        {data?.items.map((c) => (
          <li key={c.id}>
            <Card className="border-line bg-card" contentClassName="p-5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span className="font-medium">{c.authorName}</span>
                {c.authorEmail && <span className="font-mono text-xs text-muted-foreground">{c.authorEmail}</span>}
                <Badge variant={variant[c.status]} size="sm">
                  {t(c.status)}
                </Badge>
                <span className="eyebrow ml-auto">{format.dateTime(new Date(c.createdAt), { dateStyle: "medium", timeStyle: "short" })}</span>
              </div>
              <p className="mt-2 whitespace-pre-line break-words">{c.content}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                <a href={`/${locale}/blog/${c.postSlug}#comments`} target="_blank" className="truncate text-sm text-muted-foreground hover:underline">
                  {c.parentId ? `↳ ${t("replyOn")} ` : `${t("on")} `}
                  {c.postTitle}
                </a>
                <div className="flex items-center gap-1">
                  {c.status !== "visible" && (
                    <Button size="sm" variant="ghost" onClick={() => setCommentStatus(c.id, "visible")}>
                      {t("approve")}
                    </Button>
                  )}
                  {c.status !== "hidden" && (
                    <Button size="sm" variant="ghost" onClick={() => setCommentStatus(c.id, "hidden")}>
                      {t("hide")}
                    </Button>
                  )}
                  {c.status !== "spam" && (
                    <Button size="sm" variant="ghost" onClick={() => setCommentStatus(c.id, "spam")}>
                      {t("markSpam")}
                    </Button>
                  )}
                  <ConfirmButton label={tc("delete")} title={t("deleteTitle")} onConfirm={() => mutate(() => api.delete(`/api/admin/comments/${c.id}`), tc("deleted")).then(() => undefined)} />
                </div>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}

export function MessagesInbox() {
  const t = useTranslations("admin.messages");
  const tc = useTranslations("admin.common");
  const format = useFormatter();
  const [status, setStatus] = useState<MessageStatus | undefined>(undefined);
  const { data, mutate } = useAdminList<Paginated<ContactMessage>>(`/api/admin/messages${status ? `?status=${status}` : ""}`);
  const [open, setOpen] = useState<number | null>(null);

  const setMessageStatus = (id: number, next: MessageStatus) => mutate(() => api.patch(`/api/admin/messages/${id}`, { status: next }));

  const expand = (m: ContactMessage) => {
    setOpen(open === m.id ? null : m.id);
    if (m.status === "new") void api.patch(`/api/admin/messages/${m.id}`, { status: "read" });
  };

  return (
    <>
      <FilterTabs
        value={status}
        onChange={setStatus}
        options={[
          { value: undefined, label: tc("all") },
          { value: "new", label: t("new") },
          { value: "read", label: t("read") },
          { value: "archived", label: t("archived") },
          { value: "spam", label: t("spam") },
        ]}
      />
      {data && data.items.length === 0 && <p className="rounded-lg border border-dashed border-line-strong p-10 text-center text-muted-foreground">{t("empty")}</p>}
      <Card noPadding className="overflow-hidden border-line bg-card">
        <ul className="divide-y divide-line">
          {data?.items.map((m) => (
            <li key={m.id}>
              <button type="button" onClick={() => expand(m)} aria-expanded={open === m.id} className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-muted/60">
                <span aria-hidden className={cn("size-2 shrink-0 rounded-full", m.status === "new" ? "bg-signal" : "bg-transparent")} />
                <span className="w-40 shrink-0 truncate font-medium">{m.name}</span>
                <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{m.subject ?? m.message}</span>
                <span className="eyebrow shrink-0">{format.dateTime(new Date(m.createdAt), { dateStyle: "short" })}</span>
              </button>
              {open === m.id && (
                <div className="border-t border-line px-5 py-5 pl-11">
                  <p className="font-mono text-sm">
                    <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject ?? ""}`)}`} className="hover:underline">
                      {m.email}
                    </a>
                  </p>
                  <p className="mt-3 whitespace-pre-line break-words">{m.message}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-1">
                    <a
                      href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject ?? ""}`)}`}
                      className="inline-flex min-h-8 items-center rounded-md px-3 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      {t("reply")}
                    </a>
                    {m.status !== "archived" && (
                      <Button size="sm" variant="ghost" onClick={() => setMessageStatus(m.id, "archived")}>
                        {t("archive")}
                      </Button>
                    )}
                    {m.status !== "spam" && (
                      <Button size="sm" variant="ghost" onClick={() => setMessageStatus(m.id, "spam")}>
                        {t("markSpam")}
                      </Button>
                    )}
                    <ConfirmButton label={tc("delete")} title={t("deleteTitle")} onConfirm={() => mutate(() => api.delete(`/api/admin/messages/${m.id}`), tc("deleted")).then(() => undefined)} />
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
