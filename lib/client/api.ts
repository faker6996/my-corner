"use client";

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: { path: string; message: string }[];
}

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly body: ApiErrorBody,
  ) {
    super(body.message);
    this.name = "ApiRequestError";
  }

  /** Field → message map for validation errors. */
  fieldErrors(): Record<string, string> {
    return Object.fromEntries((this.body.details ?? []).map((d) => [d.path, d.message]));
  }
}

let refreshing: Promise<boolean> | null = null;

/** True when the session is usable again: renewed here, or (ROTATED) just renewed by another tab. */
async function refreshOnce(): Promise<boolean> {
  try {
    const res = await fetch("/api/auth/refresh", { method: "POST" });
    if (res.ok) return true;
    const body = await res.json().catch(() => null);
    return body?.error?.code === "ROTATED";
  } catch {
    return false;
  }
}

/**
 * One refresh for concurrent 401s: `refreshing` coalesces within this tab, the Web Lock across tabs
 * (they share cookies, so a second tab waiting on the lock retries with the cookies the first one got).
 */
function refreshSession(): Promise<boolean> {
  refreshing ??= (navigator.locks ? navigator.locks.request("mc-refresh", refreshOnce) : refreshOnce()).finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function request<T>(method: string, url: string, body?: unknown, retry = true): Promise<T> {
  const isForm = body instanceof FormData;
  const res = await fetch(url, {
    method,
    headers: body !== undefined && !isForm ? { "Content-Type": "application/json" } : undefined,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  });

  if (res.status === 401 && retry && url.startsWith("/api/admin")) {
    if (await refreshSession()) return request<T>(method, url, body, false);
    const locale = document.documentElement.lang || "vi";
    window.location.href = `/${locale}/login?next=${encodeURIComponent(window.location.pathname)}`;
  }

  if (res.status === 204) return undefined as T;
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiRequestError(res.status, json?.error ?? { code: "INTERNAL", message: res.statusText });
  return json.data as T;
}

export const api = {
  get: <T>(url: string) => request<T>("GET", url),
  post: <T>(url: string, body?: unknown) => request<T>("POST", url, body),
  put: <T>(url: string, body?: unknown) => request<T>("PUT", url, body),
  patch: <T>(url: string, body?: unknown) => request<T>("PATCH", url, body),
  delete: <T = void>(url: string) => request<T>("DELETE", url),
};

export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiRequestError ? error.message : fallback;
}
