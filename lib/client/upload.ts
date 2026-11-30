"use client";

import { api } from "./api";

/** Upload an image or PDF to the media endpoint and return its public URL. */
export async function uploadFile(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const media = await api.post<{ url: string }>("/api/admin/media", body);
  return media.url;
}

/** Upload an image for a guest article (public endpoint, images only, rate-limited). */
export async function uploadGuestImage(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const media = await api.post<{ url: string }>("/api/submissions/media", body);
  return media.url;
}
