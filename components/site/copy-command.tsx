"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Copy } from "lucide-react";

/** Terminal-style command line with a copy button. */
export function CopyCommand({ command }: { command: string }) {
  const t = useTranslations("common");
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(command);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="flex items-center justify-between gap-3 rounded-md bg-[#121210] py-2 pl-4 pr-2 font-mono text-sm text-[#e6e2d9]">
      <code className="min-w-0 truncate">
        <span className="select-none text-[#ff8a5c]">$ </span>
        {command}
      </code>
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? t("copied") : t("copy")}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded text-[#a39f96] transition-colors hover:bg-white/10 hover:text-white"
      >
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
      </button>
    </div>
  );
}
