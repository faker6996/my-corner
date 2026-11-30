import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** Section heading: mono index + label, serif title, optional trailing link. */
export function SectionHeading({
  index,
  label,
  title,
  action,
  className,
}: {
  index: string;
  label: string;
  title: ReactNode;
  action?: { href: string; label: string };
  className?: string;
}) {
  return (
    <div className={cn("mb-10 flex flex-col gap-6 border-t border-line pt-6 md:mb-14 md:flex-row md:items-end md:justify-between", className)}>
      <div>
        <p className="eyebrow mb-4">
          <span className="text-signal-ink">{index}</span> — {label}
        </p>
        <h2 className="display max-w-3xl text-4xl md:text-6xl">{title}</h2>
      </div>
      {action && <ArrowLink href={action.href}>{action.label}</ArrowLink>}
    </div>
  );
}

/** Inner-page header. */
export function PageHeader({ label, title, lead, children }: { label: string; title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header className="wrap pb-12 pt-16 md:pb-16 md:pt-24" data-enter>
      <p className="eyebrow mb-6" style={{ "--i": 0 } as React.CSSProperties}>
        {label}
      </p>
      <h1 className="display max-w-4xl text-5xl md:text-7xl" style={{ "--i": 1 } as React.CSSProperties}>
        {title}
      </h1>
      {lead && (
        <p className="mt-6 max-w-2xl text-lg text-muted-foreground" style={{ "--i": 2 } as React.CSSProperties}>
          {lead}
        </p>
      )}
      {children && <div style={{ "--i": 3 } as React.CSSProperties}>{children}</div>}
    </header>
  );
}

export function ArrowLink({ href, children, external, className }: { href: string; children: ReactNode; external?: boolean; className?: string }) {
  const classes = cn("group inline-flex min-h-11 items-center gap-1.5 text-sm font-medium", className);
  const content = (
    <>
      <span className="link-draw">{children}</span>
      <ArrowUpRight className="size-4 transition-transform duration-300 ease-[var(--ease-soft)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
    </>
  );
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
      {content}
    </a>
  ) : (
    <Link href={href} className={classes}>
      {content}
    </Link>
  );
}

/** Primary / secondary call-to-action rendered as a link with button styling. */
export function ButtonLink({
  href,
  children,
  variant = "primary",
  external,
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary";
  external?: boolean;
}) {
  const classes = cn(
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-md px-5 text-sm font-medium transition-[transform,background-color,border-color] duration-200 active:translate-y-px",
    variant === "primary" ? "bg-foreground text-background hover:bg-ink-soft" : "border border-line-strong hover:border-foreground",
  );
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
      {children}
    </a>
  ) : (
    <Link href={href} className={classes}>
      {children}
    </Link>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line-strong px-6 py-16 text-center">
      <p className="display text-3xl">{title}</p>
      {children && <div className="mt-3 text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}

export function Pill({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-full border border-line px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground", className)}>{children}</span>;
}
