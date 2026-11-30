"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { lintPost, lintSummary, type LintIssue, type PostDraft } from "@/lib/editorial/post-lint";
import { cn } from "@/lib/utils";

/** Live editorial check (docs/WRITING_GUIDE.md) shown beside the editor. */
export function LintPanel({ draft }: { draft: PostDraft }) {
  const t = useTranslations("admin.lint");
  const issues = useMemo(() => lintPost(draft), [draft]);
  const { errors, warnings } = lintSummary(issues);
  const message = (issue: LintIssue) => t(issue.rule, issue.params ?? {});

  return (
    <section className="space-y-3 rounded-lg border border-line bg-card p-5" aria-live="polite">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium">{t("title")}</p>
        <span className={cn("font-mono text-xs", errors ? "text-destructive" : warnings ? "text-warning" : "text-success")}>
          {t("summary", { errors, warnings })}
        </span>
      </div>
      {issues.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-success">
          <CheckCircle2 className="size-4" aria-hidden /> {t("ready")}
        </p>
      ) : (
        <ul className="space-y-2">
          {issues.map((issue, i) => (
            <li key={`${issue.rule}-${i}`} className="flex gap-2 text-sm leading-snug">
              {issue.level === "error" ? (
                <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-label="error" />
              ) : (
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-label="warning" />
              )}
              <span className="min-w-0 break-words text-muted-foreground">{message(issue)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
