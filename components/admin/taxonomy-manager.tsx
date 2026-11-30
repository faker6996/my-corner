"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Pencil } from "lucide-react";
import { Button, Input, Modal } from "@underverse-ui/underverse";
import { api } from "@/lib/client/api";
import type { Category, Tag } from "@/lib/models";
import { ConfirmButton } from "./confirm-button";
import { useAdminList } from "./use-admin-list";

function Panel({ title, onAdd, children }: { title: string; onAdd: () => void; children: React.ReactNode }) {
  const t = useTranslations("admin.common");
  return (
    <section className="rounded-lg border border-line bg-card">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <h2 className="text-lg font-medium">{title}</h2>
        <Button size="sm" variant="outline" onClick={onAdd}>
          {t("add")}
        </Button>
      </div>
      {children}
    </section>
  );
}

export function CategoriesManager() {
  const t = useTranslations("admin.taxonomy");
  const tc = useTranslations("admin.common");
  const { data, mutate } = useAdminList<Category[]>("/api/admin/categories");
  const [editing, setEditing] = useState<Partial<Category> | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;
    const body = { name: editing.name ?? "", slug: editing.slug ?? "", description: editing.description ?? null, sortOrder: Number(editing.sortOrder ?? 0) };
    const ok = await mutate(() => (editing.id ? api.put(`/api/admin/categories/${editing.id}`, body) : api.post("/api/admin/categories", body)));
    if (ok) setEditing(null);
  };

  return (
    <Panel title={t("categories")} onAdd={() => setEditing({ sortOrder: 0 })}>
      <ul>
        {data?.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-4 border-b border-line px-5 py-3 last:border-0">
            <div className="min-w-0">
              <p className="font-medium">{c.name}</p>
              <p className="font-mono text-xs text-muted-foreground">
                /{c.slug} · {t("postCount", { count: c.postCount ?? 0 })}
              </p>
            </div>
            <div className="flex shrink-0 gap-1">
              <button type="button" onClick={() => setEditing(c)} aria-label={tc("edit")} className="inline-flex size-9 items-center justify-center rounded-md hover:bg-muted">
                <Pencil className="size-4" />
              </button>
              <ConfirmButton label={tc("delete")} title={t("deleteCategory")} description={t("deleteCategoryBody", { name: c.name })} onConfirm={() => mutate(() => api.delete(`/api/admin/categories/${c.id}`), tc("deleted")).then(() => undefined)} />
            </div>
          </li>
        ))}
      </ul>
      <Modal isOpen={editing !== null} onClose={() => setEditing(null)} title={editing?.id ? t("editCategory") : t("newCategory")}>
        <form onSubmit={submit} className="mt-4 space-y-4">
          <Input label={t("name")} value={editing?.name ?? ""} onChange={(e) => setEditing((v) => ({ ...v, name: e.target.value }))} required autoFocus />
          <Input label={t("slug")} value={editing?.slug ?? ""} onChange={(e) => setEditing((v) => ({ ...v, slug: e.target.value }))} description={t("slugHint")} />
          <Input label={t("descriptionField")} value={editing?.description ?? ""} onChange={(e) => setEditing((v) => ({ ...v, description: e.target.value }))} />
          <Input label={t("order")} type="number" min={0} value={String(editing?.sortOrder ?? 0)} onChange={(e) => setEditing((v) => ({ ...v, sortOrder: Number(e.target.value) }))} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
              {tc("cancel")}
            </Button>
            <Button type="submit" variant="primary">
              {tc("save")}
            </Button>
          </div>
        </form>
      </Modal>
    </Panel>
  );
}

export function TagsManager() {
  const t = useTranslations("admin.taxonomy");
  const tc = useTranslations("admin.common");
  const { data, mutate } = useAdminList<Tag[]>("/api/admin/tags");
  const [editing, setEditing] = useState<Partial<Tag> | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;
    const body = { name: editing.name ?? "", slug: editing.slug ?? "" };
    const ok = await mutate(() => (editing.id ? api.put(`/api/admin/tags/${editing.id}`, body) : api.post("/api/admin/tags", body)));
    if (ok) setEditing(null);
  };

  return (
    <Panel title={t("tags")} onAdd={() => setEditing({})}>
      <ul className="flex flex-wrap gap-2 p-5">
        {data?.map((tag) => (
          <li key={tag.id} className="inline-flex items-center gap-1 rounded-full border border-line py-0.5 pl-3 pr-1">
            <button type="button" onClick={() => setEditing(tag)} className="font-mono text-xs hover:underline">
              {tag.name} <span className="text-muted-foreground">{tag.postCount ?? 0}</span>
            </button>
            <ConfirmButton
              label={tc("delete")}
              title={t("deleteTag")}
              description={t("deleteTagBody", { name: tag.name })}
              onConfirm={() => mutate(() => api.delete(`/api/admin/tags/${tag.id}`), tc("deleted")).then(() => undefined)}
              className="inline-flex size-7 items-center justify-center rounded-full text-muted-foreground hover:bg-destructive-soft hover:text-destructive"
            >
              ×
            </ConfirmButton>
          </li>
        ))}
      </ul>
      <Modal isOpen={editing !== null} onClose={() => setEditing(null)} title={editing?.id ? t("editTag") : t("newTag")}>
        <form onSubmit={submit} className="mt-4 space-y-4">
          <Input label={t("name")} value={editing?.name ?? ""} onChange={(e) => setEditing((v) => ({ ...v, name: e.target.value }))} required autoFocus />
          <Input label={t("slug")} value={editing?.slug ?? ""} onChange={(e) => setEditing((v) => ({ ...v, slug: e.target.value }))} description={t("slugHint")} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
              {tc("cancel")}
            </Button>
            <Button type="submit" variant="primary">
              {tc("save")}
            </Button>
          </div>
        </form>
      </Modal>
    </Panel>
  );
}
