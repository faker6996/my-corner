import { cn } from "@/lib/utils";

/** The mark: a corner and the signal dot. Follows the theme (tile = ink, stroke = paper). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn("size-7 shrink-0", className)}>
      <rect width="64" height="64" rx="14" fill="var(--foreground)" />
      <path d="M18 46V18h28" stroke="var(--background)" strokeWidth="7" strokeLinecap="square" fill="none" />
      <circle cx="42" cy="42" r="6" fill="var(--signal)" />
    </svg>
  );
}

/** Logo lockup: mark + "bachtv." wordmark. Pass `markOnly` where space is tight. */
export function Wordmark({ className, markOnly }: { className?: string; markOnly?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 font-mono text-[15px] font-medium tracking-tight", className)}>
      <LogoMark />
      {!markOnly && (
        <span>
          bachtv<span className="text-signal">.</span>
        </span>
      )}
    </span>
  );
}
