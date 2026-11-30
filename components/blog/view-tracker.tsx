"use client";

import { useEffect } from "react";

/** Counts a view once the reader has stayed a few seconds (skips bounces and prefetches). */
export function ViewTracker({ postId }: { postId: number }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      fetch(`/api/posts/${postId}/view`, { method: "POST", keepalive: true }).catch(() => undefined);
    }, 4000);
    return () => clearTimeout(timer);
  }, [postId]);
  return null;
}
