"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Pencil } from "lucide-react";
import { Badge, Button, Card, Input, Modal, NumberInput } from "@underverse-ui/underverse";
import { api } from "@/lib/client/api";
import type { Category, Tag } from "@/lib/models";
import { ConfirmButton } from "./confirm-button";
import { useAdminList } from "./use-admin-list";

function Panel({ title, onAdd, children }: { title: string; onAdd: () => void; children: React.ReactNode }) {
  const t = useTranslations("admin.common");
  return (
    <Card
      noPadding
      className="border-line bg-card"
      title={
        <div className="flex items-center justify-between gap-3">
          <span>{title}</span>
          <Button size="sm" variant="outline" onClick={onAdd}>
            {t("add")}
          </Button>
        </div>
      }
    >
      {children}
    </Card>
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
            <div className="flex shrink-0 items-center gap-1">
              <Button type="button" variant="ghost" size="icon" icon={Pencil} onClick={() => setEditing(c)} aria-label={tc("edit")} />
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
          <NumberInput label={t("order")} min={0} value={editing?.sortOrder ?? 0} onChange={(e) => setEditing((v) => ({ ...v, sortOrder: Number(e.target.value) || 0 }))} showSteppers />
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
          <li key={tag.id} className="inline-flex items-center gap-1">
            <Badge variant="outline" size="md" clickable onClick={() => setEditing(tag)} className="font-mono">
              {tag.name} <span className="ml-1 text-muted-foreground">{tag.postCount ?? 0}</span>
            </Badge>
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
