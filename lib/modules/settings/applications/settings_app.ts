import "server-only";
import { cached, invalidate, TAGS } from "@/lib/core/cache";
import type { Locale } from "@/lib/models";
import {
  SHARED_SETTING_KEYS,
  settingDefaults,
  settingSchemas,
  type SettingKey,
  type SettingValue,
  type SiteContent,
} from "@/lib/models/settings";
import { settingsRepo } from "../repositories/settings_repo";

const storageLocale = (key: SettingKey, locale: Locale) => (SHARED_SETTING_KEYS.includes(key) ? "*" : locale);

/** Merge stored JSON over defaults; invalid stored values fall back to defaults. */
function resolve<K extends SettingKey>(key: K, stored: unknown): SettingValue<K> {
  const parsed = settingSchemas[key].safeParse(stored);
  return (parsed.success ? parsed.data : settingDefaults[key]) as SettingValue<K>;
}

async function load(locale: Locale): Promise<SiteContent> {
  const stored = await settingsRepo.forLocale(locale);
  return {
    profile: resolve("profile", stored.profile),
    skills: resolve("skills", stored.skills),
    experience: resolve("experience", stored.experience),
    contact: resolve("contact", stored.contact),
  };
}

const loadCached = cached(load, "settings:site", [TAGS.settings]);

export const settingsApp = {
  /** Public site content for a locale (cached). */
  site: (locale: Locale) => loadCached(locale),

  /** Uncached read for the admin editor. */
  forAdmin: (locale: Locale) => load(locale),

  async save<K extends SettingKey>(key: K, locale: Locale, value: unknown): Promise<SettingValue<K>> {
    const parsed = settingSchemas[key].parse(value) as SettingValue<K>;
    await settingsRepo.upsert(key, storageLocale(key, locale), parsed);
    invalidate(TAGS.settings);
    return parsed;
  },

  /** Which content blocks are still empty, for the admin dashboard checklist. */
  async missing(): Promise<string[]> {
    const [vi, en] = await Promise.all([load("vi"), load("en")]);
    const gaps: string[] = [];
    for (const [locale, site] of [["vi", vi], ["en", en]] as const) {
      if (!site.profile.headline) gaps.push(`profile.headline (${locale})`);
      if (!site.profile.intro) gaps.push(`profile.intro (${locale})`);
      if (!site.profile.bio) gaps.push(`profile.bio (${locale})`);
      if (!site.skills.groups.length) gaps.push(`skills (${locale})`);
      if (!site.experience.items.length) gaps.push(`experience (${locale})`);
    }
    if (!vi.contact.email) gaps.push("contact.email");
    if (!vi.contact.avatarUrl) gaps.push("contact.avatarUrl");
    return gaps;
  },
};
