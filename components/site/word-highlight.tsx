"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface Token {
  word: string;
  accent: boolean;
}

/** "*phrase*" marks accent words; everything else is plain. */
function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  text.split(/(\*[^*]+\*)/).forEach((part) => {
    const accent = part.startsWith("*") && part.endsWith("*");
    const clean = accent ? part.slice(1, -1) : part;
    clean
      .split(/\s+/)
      .filter(Boolean)
      .forEach((word) => tokens.push({ word, accent }));
  });
  return tokens;
}

/**
 * Statement that resolves to ink word by word as it crosses the middle of the screen,
 * accent words turning signal orange; it runs back on the way up.
 * Rendered fully inked on the server and under reduced motion.
 */
export function WordHighlight({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [live, setLive] = useState(false);
  const tokens = tokenize(text);

  useEffect(() => {
    const root = ref.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const words = Array.from(root.querySelectorAll<HTMLSpanElement>("[data-word]"));
    let frame = 0;

    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.55;
      for (const word of words) {
        const rect = word.getBoundingClientRect();
        word.toggleAttribute("data-on", rect.top + rect.height / 2 < line);
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    setLive(true);
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <p ref={ref} className={cn("word-highlight", live && "is-live", className)}>
      {tokens.map((token, i) => (
        <span key={i} data-word data-accent={token.accent || undefined}>
          {token.word}{" "}
        </span>
      ))}
    </p>
  );
}
