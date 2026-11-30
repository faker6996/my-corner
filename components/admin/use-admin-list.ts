"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useToast } from "@underverse-ui/underverse";
import { api, errorMessage } from "@/lib/client/api";

/** Load a list from an admin endpoint and expose a reload + a mutation helper with toasts. */
export function useAdminList<T>(url: string) {
  const t = useTranslations("admin.common");
  const { addToast } = useToast();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState(false);

  const reload = useCallback(async () => {
    try {
      setData(await api.get<T>(url));
      setError(false);
    } catch {
      setError(true);
    }
  }, [url]);

  useEffect(() => {
    void reload();
  }, [reload]);

  /** Run a mutation, toast the outcome, reload on success. Returns true when it succeeded. */
  const mutate = useCallback(
    async (fn: () => Promise<unknown>, successMessage = t("saved")) => {
      try {
        await fn();
        addToast({ type: "success", message: successMessage });
        await reload();
        return true;
      } catch (err) {
        addToast({ type: "error", message: errorMessage(err, t("failed")) });
        return false;
      }
    },
    [addToast, reload, t],
  );

  return { data, error, reload, mutate };
}
