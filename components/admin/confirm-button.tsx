"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button, Modal, useToast } from "@underverse-ui/underverse";
import { errorMessage } from "@/lib/client/api";

/** Destructive action behind a confirmation dialog. */
export function ConfirmButton({
  label,
  title,
  description,
  onConfirm,
  children,
  className,
}: {
  label: string;
  title: string;
  description?: string;
  onConfirm: () => Promise<void>;
  children?: ReactNode;
  className?: string;
}) {
  const t = useTranslations("admin.common");
  const { addToast } = useToast();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const confirm = async () => {
    setPending(true);
    try {
      await onConfirm();
      setOpen(false);
    } catch (error) {
      addToast({ type: "error", message: errorMessage(error, t("failed")) });
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={className ?? "inline-flex min-h-9 items-center rounded-md px-2 text-sm text-destructive hover:bg-destructive-soft"}
        aria-label={children ? label : undefined}
      >
        {children ?? label}
      </button>
      <Modal isOpen={open} onClose={() => setOpen(false)} title={title} description={description} size="sm">
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            {t("cancel")}
          </Button>
          <Button variant="danger" loading={pending} onClick={confirm}>
            {label}
          </Button>
        </div>
      </Modal>
    </>
  );
}
