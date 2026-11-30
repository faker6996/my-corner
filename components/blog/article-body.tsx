"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";

/** Renders sanitised server HTML and attaches copy buttons to every code block. */
export function ArticleBody({ html }: { html: string }) {
  const t = useTranslations("blog");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;

    const copyLabel = t("copyCode");
    const copiedLabel = t("copiedCode");
    const buttons: HTMLButtonElement[] = [];
    const timers: number[] = [];

    for (const block of root.querySelectorAll<HTMLElement>(".code-block")) {
      const code = block.querySelector("code");
      if (!code || block.querySelector(".code-copy-btn")) continue;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "code-copy-btn";
      btn.textContent = copyLabel;
      btn.setAttribute("aria-label", copyLabel);

      btn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(code.textContent ?? "");
          btn.textContent = copiedLabel;
          btn.dataset.copied = "true";
          btn.setAttribute("aria-label", copiedLabel);
          const id = window.setTimeout(() => {
            btn.textContent = copyLabel;
            delete btn.dataset.copied;
            btn.setAttribute("aria-label", copyLabel);
          }, 1600);
          timers.push(id);
        } catch {
          // Clipboard API may be unavailable on non-HTTPS origins.
        }
      });

      block.appendChild(btn);
      buttons.push(btn);
    }

    return () => {
      for (const id of timers) window.clearTimeout(id);
      for (const btn of buttons) btn.remove();
    };
  }, [html, t]);

  return <div ref={ref} className="prose-article" dangerouslySetInnerHTML={{ __html: html }} />;
}
