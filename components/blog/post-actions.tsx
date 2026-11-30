"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Heart, Link2 } from "lucide-react";
import { useToast } from "@underverse-ui/underverse";
import { api } from "@/lib/client/api";
import { cn } from "@/lib/utils";

type Platform = "facebook" | "x" | "linkedin" | "copy";

const SHARE_URL: Record<Exclude<Platform, "copy">, (url: string, title: string) => string> = {
  facebook: (url) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
  x: (url, title) => `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
  linkedin: (url) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
};

export function PostActions({ postId, title, url, initialLikes }: { postId: number; title: string; url: string; initialLikes: number }) {
  const t = useTranslations("blog");
  const { addToast } = useToast();
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(initialLikes);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .get<{ liked: boolean; likeCount: number }>(`/api/posts/${postId}/like`)
      .then((state) => {
        setLiked(state.liked);
        setLikes(state.likeCount);
      })
      .catch(() => undefined);
  }, [postId]);

  const toggleLike = async () => {
    setBusy(true);
    setLiked((v) => !v);
    setLikes((n) => n + (liked ? -1 : 1));
    try {
      const state = await api.post<{ liked: boolean; likeCount: number }>(`/api/posts/${postId}/like`);
      setLiked(state.liked);
      setLikes(state.likeCount);
    } catch {
      setLiked(liked);
      setLikes(likes);
    } finally {
      setBusy(false);
    }
  };

  const share = async (platform: Platform) => {
    api.post(`/api/posts/${postId}/share`, { platform }).catch(() => undefined);
    if (platform === "copy") {
      await navigator.clipboard.writeText(url);
      addToast({ type: "success", message: t("linkCopied") });
      return;
    }
    window.open(SHARE_URL[platform](url, title), "_blank", "noopener,noreferrer,width=640,height=560");
  };

  const shareButton = "inline-flex min-h-11 items-center px-3 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground";

  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <button
        type="button"
        onClick={toggleLike}
        disabled={busy}
        aria-pressed={liked}
        className={cn(
          "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm transition-[color,border-color,transform] active:scale-95",
          liked ? "border-signal text-signal-ink" : "border-line-strong hover:border-foreground",
        )}
      >
        <Heart className={cn("size-4 transition-transform", liked && "scale-110 fill-current")} aria-hidden />
        {t("like")} <span className="font-mono text-xs opacity-70">{likes}</span>
      </button>
      <div className="flex flex-wrap items-center" role="group" aria-label={t("share")}>
        <span className="eyebrow mr-1">{t("share")}</span>
        <button type="button" className={shareButton} onClick={() => share("x")}>
          X
        </button>
        <button type="button" className={shareButton} onClick={() => share("facebook")}>
          Facebook
        </button>
        <button type="button" className={shareButton} onClick={() => share("linkedin")}>
          LinkedIn
        </button>
        <button type="button" className={cn(shareButton, "gap-1.5")} onClick={() => share("copy")}>
          <Link2 className="size-3.5" aria-hidden /> {t("copyLink")}
        </button>
      </div>
    </div>
  );
}
