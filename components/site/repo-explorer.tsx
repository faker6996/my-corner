"use client";

import { useMemo, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { GitFork, Search, Star } from "lucide-react";
import { Combobox } from "@underverse-ui/underverse";
import type { GithubRepo } from "@/lib/models";
import { cn } from "@/lib/utils";

type Sort = "pushed" | "stars" | "name";

/** Filterable list of public GitHub repositories. */
export function RepoExplorer({ repos }: { repos: GithubRepo[] }) {
  const t = useTranslations("projects");
  const format = useFormatter();
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("pushed");
  const sortOptions = [
    { value: "pushed", label: t("sortRecent") },
    { value: "stars", label: t("sortStars") },
    { value: "name", label: t("sortName") },
  ];

  const languages = useMemo(() => {
    const counts = new Map<string, number>();
    for (const repo of repos) if (repo.language) counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name);
  }, [repos]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return repos
      .filter((r) => (!language || r.language === language) && (!q || `${r.name} ${r.description ?? ""} ${r.topics.join(" ")}`.toLowerCase().includes(q)))
      .sort((a, b) => (sort === "stars" ? b.stars - a.stars : sort === "name" ? a.name.localeCompare(b.name) : b.pushedAt.localeCompare(a.pushedAt)));
  }, [repos, query, language, sort]);

  return (
    <div>
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <label className="relative block md:w-80">
          <span className="sr-only">{t("search")}</span>
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("search")}
            className="h-11 w-full rounded-md border border-line-strong bg-card pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-foreground"
          />
        </label>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span aria-hidden className="whitespace-nowrap">{t("sortBy")}</span>
          <Combobox
            label={t("sortBy")}
            labelClassName="sr-only"
            className="min-w-44"
            options={sortOptions}
            value={sort}
            onChange={(value) => setSort((value || "pushed") as Sort)}
            enableSearch={false}
          />
        </div>
      </div>

      <div role="group" aria-label={t("language")} className="mt-4 flex flex-wrap gap-2">
        {[null, ...languages].map((lang) => (
          <button
            key={lang ?? "all"}
            type="button"
            aria-pressed={language === lang}
            onClick={() => setLanguage(lang)}
            className={cn(
              "min-h-9 rounded-full border px-3 font-mono text-xs transition-colors",
              language === lang ? "border-foreground bg-foreground text-background" : "border-line text-muted-foreground hover:border-line-strong hover:text-foreground",
            )}
          >
            {lang ?? t("allLanguages")}
          </button>
        ))}
      </div>

      <p className="eyebrow mt-8" aria-live="polite">
        {t("repoCount", { count: visible.length })}
      </p>
      <ul className="mt-3">
        {visible.map((repo) => (
          <li key={repo.fullName} className="group relative grid gap-2 border-t border-line py-5 md:grid-cols-12 md:items-baseline md:gap-6">
            <a href={repo.url} target="_blank" rel="noopener noreferrer" className="font-mono text-base after:absolute after:inset-0 md:col-span-4">
              <span className="link-draw">{repo.name}</span>
              {repo.isArchived && <span className="ml-2 text-xs text-muted-foreground">({t("archived")})</span>}
            </a>
            <p className="text-sm text-muted-foreground md:col-span-5">{repo.description ?? "—"}</p>
            <div className="eyebrow flex items-center gap-4 md:col-span-3 md:justify-end">
              {repo.language && <span>{repo.language}</span>}
              <span className="inline-flex items-center gap-1">
                <Star aria-hidden className="size-3" />
                {repo.stars}
              </span>
              {repo.forks > 0 && (
                <span className="inline-flex items-center gap-1">
                  <GitFork aria-hidden className="size-3" />
                  {repo.forks}
                </span>
              )}
              <time dateTime={repo.pushedAt}>{format.dateTime(new Date(repo.pushedAt), { month: "short", year: "numeric" })}</time>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
