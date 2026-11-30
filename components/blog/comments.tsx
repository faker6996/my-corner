"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Button, Input, Textarea } from "@underverse-ui/underverse";
import { api, ApiRequestError } from "@/lib/client/api";
import type { Comment } from "@/lib/models";

const AUTHOR_KEY = "comment-author";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function CommentForm({ postId, parentId, onPosted, onCancel }: { postId: number; parentId: number | null; onPosted: (c: Comment) => void; onCancel?: () => void }) {
  const t = useTranslations("comments");
  const [author, setAuthor] = useState({ name: "", email: "" });
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(AUTHOR_KEY) ?? "null");
      if (saved?.name) setAuthor({ name: saved.name, email: saved.email ?? "" });
    } catch {
      // ignore malformed storage
    }
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const website = String(new FormData(event.currentTarget).get("website") ?? "");
    setSending(true);
    setError("");
    setFieldErrors({});
    try {
      const comment = await api.post<Comment>(`/api/posts/${postId}/comments`, {
        authorName: author.name,
        authorEmail: author.email,
        content,
        parentId,
        website,
      });
      localStorage.setItem(AUTHOR_KEY, JSON.stringify(author));
      setContent("");
      onPosted(comment);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setFieldErrors(err.fieldErrors());
        setError(err.status === 429 ? t("tooMany") : err.status === 422 ? t("checkFields") : err.message);
      } else {
        setError(t("failed"));
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label={t("name")}
          value={author.name}
          onChange={(e) => setAuthor((a) => ({ ...a, name: e.target.value }))}
          required
          minLength={2}
          maxLength={80}
          autoComplete="name"
          error={fieldErrors.authorName && t("nameError")}
        />
        <Input
          label={t("emailOptional")}
          type="email"
          value={author.email}
          onChange={(e) => setAuthor((a) => ({ ...a, email: e.target.value }))}
          maxLength={150}
          autoComplete="email"
          description={t("emailHint")}
          error={fieldErrors.authorEmail && t("emailError")}
        />
      </div>
      <Textarea
        label={parentId ? t("reply") : t("comment")}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        required
        minLength={2}
        maxLength={2000}
        rows={4}
        error={fieldErrors.content && t("contentError")}
      />
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-3">
        <Button type="submit" variant="primary" loading={sending}>
          {parentId ? t("postReply") : t("post")}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            {t("cancel")}
          </Button>
        )}
      </div>
    </form>
  );
}

function CommentItem({ comment, onReply, replying }: { comment: Comment; onReply?: () => void; replying?: boolean }) {
  const t = useTranslations("comments");
  const format = useFormatter();
  return (
    <div className="flex gap-4">
      <div aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-xs">
        {initials(comment.authorName)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="font-medium">{comment.authorName}</span>
          <time className="eyebrow" dateTime={comment.createdAt}>
            {format.relativeTime(new Date(comment.createdAt))}
          </time>
        </p>
        <p className="mt-1 whitespace-pre-line break-words text-ink-soft">{comment.content}</p>
        {onReply && !replying && (
          <button type="button" onClick={onReply} className="link-draw mt-2 inline-flex min-h-9 items-center text-sm text-muted-foreground">
            {t("reply")}
          </button>
        )}
      </div>
    </div>
  );
}

/** Guest comments: one level of replies, posted without an account. */
export function Comments({ postId, allowComments }: { postId: number; allowComments: boolean }) {
  const t = useTranslations("comments");
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [replyTo, setReplyTo] = useState<number | null>(null);

  const load = useCallback(() => {
    api
      .get<Comment[]>(`/api/posts/${postId}/comments`)
      .then(setComments)
      .catch(() => setComments([]));
  }, [postId]);

  useEffect(load, [load]);

  const threads = useMemo(() => {
    const list = comments ?? [];
    return list.filter((c) => !c.parentId).map((root) => ({ root, replies: list.filter((c) => c.parentId === root.id) }));
  }, [comments]);

  const added = (comment: Comment) => {
    setReplyTo(null);
    if (comment.status === "visible") setComments((list) => [...(list ?? []), comment]);
  };

  return (
    <div className="border-t border-line pt-10">
      <h2 id="comments" className="display text-4xl">
        {t("title")} {comments && comments.length > 0 && <span className="font-mono text-base text-muted-foreground">({comments.length})</span>}
      </h2>

      {comments === null ? (
        <p className="mt-6 text-sm text-muted-foreground">{t("loading")}</p>
      ) : threads.length === 0 ? (
        <p className="mt-6 text-muted-foreground">{allowComments ? t("empty") : t("closed")}</p>
      ) : (
        <ol className="mt-8 space-y-8">
          {threads.map(({ root, replies }) => (
            <li key={root.id}>
              <CommentItem comment={root} onReply={allowComments ? () => setReplyTo(root.id) : undefined} replying={replyTo === root.id} />
              {(replies.length > 0 || replyTo === root.id) && (
                <ol className="ml-5 mt-6 space-y-6 border-l border-line pl-9">
                  {replies.map((reply) => (
                    <li key={reply.id}>
                      <CommentItem comment={reply} />
                    </li>
                  ))}
                  {replyTo === root.id && (
                    <li>
                      <CommentForm postId={postId} parentId={root.id} onPosted={added} onCancel={() => setReplyTo(null)} />
                    </li>
                  )}
                </ol>
              )}
            </li>
          ))}
        </ol>
      )}

      {allowComments && (
        <div className="mt-12 rounded-lg border border-line bg-card p-6 md:p-8">
          <h3 className="mb-6 text-lg font-medium">{t("leave")}</h3>
          <CommentForm postId={postId} parentId={null} onPosted={added} />
        </div>
      )}
    </div>
  );
}
