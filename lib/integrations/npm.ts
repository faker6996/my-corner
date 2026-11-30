import "server-only";
import { logger } from "@/lib/core/logger";
import type { NpmPackageInfo } from "@/lib/models";

/** Latest version and last-month downloads of an npm package; null when unavailable. */
export async function fetchNpmPackage(name: string): Promise<NpmPackageInfo | null> {
  const encoded = name.replace("/", "%2F");
  try {
    const [meta, downloads] = await Promise.all([
      fetch(`https://registry.npmjs.org/${encoded}/latest`, { next: { revalidate: 3600 } }),
      fetch(`https://api.npmjs.org/downloads/point/last-month/${name}`, { next: { revalidate: 3600 } }),
    ]);
    if (!meta.ok) return null;
    const { version } = (await meta.json()) as { version: string };
    const monthlyDownloads = downloads.ok ? ((await downloads.json()) as { downloads?: number }).downloads ?? null : null;
    return { name, version, monthlyDownloads };
  } catch (error) {
    logger.warn("npm", error);
    return null;
  }
}
