"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle, XCircle } from "lucide-react";
import { Alert, Badge, Card } from "@underverse-ui/underverse";
import { lintPost, lintSummary, type LintIssue, type PostDraft } from "@/lib/editorial/post-lint";

/** Live editorial check (docs/WRITING_GUIDE.md) shown beside the editor. */
export function LintPanel({ draft }: { draft: PostDraft }) {
  const t = useTranslations("admin.lint");
  const issues = useMemo(() => lintPost(draft), [draft]);
  const { errors, warnings } = lintSummary(issues);
  const message = (issue: LintIssue) => t(issue.rule, issue.params ?? {});

  return (
    <Card
      aria-live="polite"
      className="border-line bg-card"
      contentClassName="space-y-3 p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium">
          {t("title")} ({draft.locale.toUpperCase()})
        </p>
        <Badge size="sm" variant={errors ? "destructive" : warnings ? "warning" : "success"}>
          {t("summary", { errors, warnings })}
        </Badge>
      </div>
      {issues.length === 0 ? (
        <Alert variant="success" description={t("ready")} />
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
    </Card>
  );
}
