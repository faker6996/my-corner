import "server-only";
import { sql } from "@/lib/core/db";

export const settingsRepo = {
  async forLocale(locale: string): Promise<Record<string, unknown>> {
    const rows = await sql<{ key: string; value: unknown }>(`SELECT key, value FROM site_settings WHERE locale IN ($1, '*')`, [locale]);
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  },

  async upsert(key: string, locale: string, value: unknown): Promise<void> {
    await sql(
      `INSERT INTO site_settings (key, locale, value, updated_at) VALUES ($1, $2, $3, NOW())
       ON CONFLICT (key, locale) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
      [key, locale, JSON.stringify(value)],
    );
  },
};
