"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Eye, EyeOff, Pencil, Star } from "lucide-react";
import { Badge, Button, Input, Modal, Switch, Textarea } from "@underverse-ui/underverse";
import { api } from "@/lib/client/api";
import { uploadFile } from "@/lib/client/upload";
import type { DocLink, GithubRepo, Project, ProjectKind } from "@/lib/models";
import { cn } from "@/lib/utils";
import { ConfirmButton } from "./confirm-button";
import { useAdminList } from "./use-admin-list";

type ProjectDraft = Omit<Project, "id"> & { id?: number };

const emptyProject: ProjectDraft = {
  repoFullName: null,
  title: "",
  descriptionVi: null,
  descriptionEn: null,
  kind: "project",
  coverUrl: null,
  repoUrl: null,
  demoUrl: null,
  docsUrl: null,
  npmPackage: null,
  tech: [],
  isFeatured: true,
  sortOrder: 0,
};

const selectClass = "h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus:border-foreground";

function ProjectForm({ draft, onChange, onSubmit, onCancel }: { draft: ProjectDraft; onChange: (d: ProjectDraft) => void; onSubmit: () => void; onCancel: () => void }) {
  const t = useTranslations("admin.projects");
  const tc = useTranslations("admin.common");
  const set = <K extends keyof ProjectDraft>(key: K, value: ProjectDraft[K]) => onChange({ ...draft, [key]: value });
  const text = (v: string) => v || null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
      <Input label={t("titleField")} value={draft.title} onChange={(e) => set("title", e.target.value)} required className="sm:col-span-2" />
      <Input label={t("repo")} value={draft.repoFullName ?? ""} onChange={(e) => set("repoFullName", text(e.target.value))} placeholder="faker6996/ziply" description={t("repoHint")} />
      <label className="block space-y-1.5 text-sm">
        <span className="font-medium">{t("kind")}</span>
        <select className={selectClass} value={draft.kind} onChange={(e) => set("kind", e.target.value as ProjectKind)}>
          <option value="project">{t("kindProject")}</option>
          <option value="library">{t("kindLibrary")}</option>
          <option value="tool">{t("kindTool")}</option>
        </select>
      </label>
      <Textarea label={t("descriptionVi")} value={draft.descriptionVi ?? ""} onChange={(e) => set("descriptionVi", text(e.target.value))} rows={3} maxLength={600} />
      <Textarea label={t("descriptionEn")} value={draft.descriptionEn ?? ""} onChange={(e) => set("descriptionEn", text(e.target.value))} rows={3} maxLength={600} />
      <Input label={t("repoUrl")} value={draft.repoUrl ?? ""} onChange={(e) => set("repoUrl", text(e.target.value))} placeholder="https://" />
      <Input label={t("demoUrl")} value={draft.demoUrl ?? ""} onChange={(e) => set("demoUrl", text(e.target.value))} placeholder="https://" />
      <Input label={t("docsUrl")} value={draft.docsUrl ?? ""} onChange={(e) => set("docsUrl", text(e.target.value))} placeholder="https://" />
      <Input label={t("npm")} value={draft.npmPackage ?? ""} onChange={(e) => set("npmPackage", text(e.target.value))} placeholder="@scope/name" />
      <Input
        label={t("tech")}
        value={draft.tech.join(", ")}
        onChange={(e) =>
          set(
            "tech",
            e.target.value
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
          )
        }
        description={t("techHint")}
      />
      <Input label={t("order")} type="number" min={0} value={String(draft.sortOrder)} onChange={(e) => set("sortOrder", Number(e.target.value))} />
      <div className="space-y-2 sm:col-span-2">
        <Input label={t("cover")} value={draft.coverUrl ?? ""} onChange={(e) => set("coverUrl", text(e.target.value))} placeholder="https://" />
        <label className="link-draw inline-flex min-h-9 cursor-pointer items-center text-sm text-muted-foreground">
          {t("uploadCover")}
          <input type="file" accept="image/*" className="sr-only" onChange={async (e) => e.target.files?.[0] && set("coverUrl", await uploadFile(e.target.files[0]))} />
        </label>
      </div>
      <Switch checked={draft.isFeatured} onCheckedChange={(v) => set("isFeatured", v)} label={t("featured")} />
      <div className="flex justify-end gap-2 sm:col-span-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          {tc("cancel")}
        </Button>
        <Button type="submit" variant="primary">
          {tc("save")}
        </Button>
      </div>
    </form>
  );
}

export function ProjectsManager() {
  const t = useTranslations("admin.projects");
  const tc = useTranslations("admin.common");
  const projects = useAdminList<Project[]>("/api/admin/projects");
  const repos = useAdminList<(GithubRepo & { hidden: boolean })[]>("/api/admin/github");
  const [draft, setDraft] = useState<ProjectDraft | null>(null);

  const save = async () => {
    if (!draft) return;
    const { id, ...body } = draft;
    const ok = await projects.mutate(() => (id ? api.put(`/api/admin/projects/${id}`, body) : api.post("/api/admin/projects", body)));
    if (ok) setDraft(null);
  };

  const featureRepo = (repo: GithubRepo) =>
    setDraft({
      ...emptyProject,
      repoFullName: repo.fullName,
      title: repo.name,
      descriptionEn: repo.description,
      repoUrl: repo.url,
      demoUrl: repo.homepage,
      tech: repo.language ? [repo.language] : [],
      sortOrder: (projects.data?.length ?? 0) + 1,
    });

  const kindLabel: Record<ProjectKind, string> = { project: t("kindProject"), library: t("kindLibrary"), tool: t("kindTool") };
  const linked = new Set(projects.data?.map((p) => p.repoFullName?.toLowerCase()).filter(Boolean));

  return (
    <div className="space-y-10">
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-medium">{t("curated")}</h2>
          <Button size="sm" variant="outline" onClick={() => setDraft({ ...emptyProject, sortOrder: (projects.data?.length ?? 0) + 1 })}>
            {tc("add")}
          </Button>
        </div>
        <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-card">
          {projects.data?.map((p) => (
            <li key={p.id} className="flex items-center gap-4 px-5 py-3">
              <span className="w-6 font-mono text-xs text-muted-foreground">{p.sortOrder}</span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-medium">
                  {p.title}
                  <Badge size="sm" variant="outline">
                    {kindLabel[p.kind]}
                  </Badge>
                  {!p.isFeatured && p.kind !== "library" && (
                    <Badge size="sm" variant="ghost">
                      {t("notFeatured")}
                    </Badge>
                  )}
                </p>
                <p className="truncate font-mono text-xs text-muted-foreground">{p.repoFullName ?? p.npmPackage ?? p.docsUrl ?? "—"}</p>
              </div>
              <button type="button" onClick={() => setDraft(p)} aria-label={tc("edit")} className="inline-flex size-9 items-center justify-center rounded-md hover:bg-muted">
                <Pencil className="size-4" />
              </button>
              <ConfirmButton label={tc("delete")} title={t("deleteTitle")} description={p.title} onConfirm={() => projects.mutate(() => api.delete(`/api/admin/projects/${p.id}`), tc("deleted")).then(() => undefined)} />
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-medium">{t("github")}</h2>
        <p className="mb-4 mt-1 text-sm text-muted-foreground">{t("githubHint")}</p>
        {repos.error && <p className="text-sm text-destructive">{t("githubError")}</p>}
        <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-card">
          {repos.data?.map((repo) => (
            <li key={repo.fullName} className={cn("flex items-center gap-4 px-5 py-3", repo.hidden && "opacity-50")}>
              <div className="min-w-0 flex-1">
                <a href={repo.url} target="_blank" rel="noopener noreferrer" className="font-mono text-sm hover:underline">
                  {repo.name}
                </a>
                <p className="truncate text-xs text-muted-foreground">
                  {[repo.language, repo.isFork && "fork", repo.description].filter(Boolean).join(" · ") || "—"}
                </p>
              </div>
              {linked.has(repo.fullName.toLowerCase()) ? (
                <Badge size="sm" variant="success">
                  {t("featuredBadge")}
                </Badge>
              ) : (
                <Button size="sm" variant="ghost" icon={Star} onClick={() => featureRepo(repo)}>
                  {t("feature")}
                </Button>
              )}
              <button
                type="button"
                onClick={() => repos.mutate(() => api.patch("/api/admin/github", { fullName: repo.fullName, hidden: !repo.hidden }))}
                aria-label={repo.hidden ? t("show") : t("hide")}
                aria-pressed={repo.hidden}
                className="inline-flex size-9 items-center justify-center rounded-md hover:bg-muted"
              >
                {repo.hidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <Modal isOpen={draft !== null} onClose={() => setDraft(null)} title={draft?.id ? t("editTitle") : t("newTitle")} size="lg">
        {draft && <ProjectForm draft={draft} onChange={setDraft} onSubmit={save} onCancel={() => setDraft(null)} />}
      </Modal>
    </div>
  );
}

type DocDraft = Omit<DocLink, "id"> & { id?: number };
const emptyDoc: DocDraft = { title: "", descriptionVi: null, descriptionEn: null, url: "", npmPackage: null, sortOrder: 0, isActive: true };

export function DocLinksManager() {
  const t = useTranslations("admin.docs");
  const tc = useTranslations("admin.common");
  const { data, mutate } = useAdminList<DocLink[]>("/api/admin/doc-links");
  const [draft, setDraft] = useState<DocDraft | null>(null);
  const set = <K extends keyof DocDraft>(key: K, value: DocDraft[K]) => setDraft((d) => (d ? { ...d, [key]: value } : d));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const { id, ...body } = draft;
    const ok = await mutate(() => (id ? api.put(`/api/admin/doc-links/${id}`, body) : api.post("/api/admin/doc-links", body)));
    if (ok) setDraft(null);
  };

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button size="sm" variant="outline" onClick={() => setDraft({ ...emptyDoc, sortOrder: (data?.length ?? 0) + 1 })}>
          {tc("add")}
        </Button>
      </div>
      <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-card">
        {data?.map((d) => (
          <li key={d.id} className={cn("flex items-center gap-4 px-5 py-3", !d.isActive && "opacity-50")}>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{d.title}</p>
              <p className="truncate font-mono text-xs text-muted-foreground">{d.url}</p>
            </div>
            <button type="button" onClick={() => setDraft(d)} aria-label={tc("edit")} className="inline-flex size-9 items-center justify-center rounded-md hover:bg-muted">
              <Pencil className="size-4" />
            </button>
            <ConfirmButton label={tc("delete")} title={t("deleteTitle")} description={d.title} onConfirm={() => mutate(() => api.delete(`/api/admin/doc-links/${d.id}`), tc("deleted")).then(() => undefined)} />
          </li>
        ))}
      </ul>
      <Modal isOpen={draft !== null} onClose={() => setDraft(null)} title={draft?.id ? t("editTitle") : t("newTitle")} size="lg">
        {draft && (
          <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input label={t("titleField")} value={draft.title} onChange={(e) => set("title", e.target.value)} required />
            <Input label="URL" type="url" value={draft.url} onChange={(e) => set("url", e.target.value)} required placeholder="https://" />
            <Textarea label={t("descriptionVi")} value={draft.descriptionVi ?? ""} onChange={(e) => set("descriptionVi", e.target.value || null)} rows={3} />
            <Textarea label={t("descriptionEn")} value={draft.descriptionEn ?? ""} onChange={(e) => set("descriptionEn", e.target.value || null)} rows={3} />
            <Input label={t("npm")} value={draft.npmPackage ?? ""} onChange={(e) => set("npmPackage", e.target.value || null)} placeholder="@scope/name" />
            <Input label={t("order")} type="number" min={0} value={String(draft.sortOrder)} onChange={(e) => set("sortOrder", Number(e.target.value))} />
            <Switch checked={draft.isActive} onCheckedChange={(v) => set("isActive", v)} label={t("active")} />
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="ghost" onClick={() => setDraft(null)}>
                {tc("cancel")}
              </Button>
              <Button type="submit" variant="primary">
                {tc("save")}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
