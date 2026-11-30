import { z } from "zod";

// Site content edited from /admin/settings. Each key is stored per locale,
// except `contact` which is shared ('*').

const url = z.union([z.literal(""), z.string().url()]);

export const profileSchema = z.object({
  name: z.string().trim().max(100),
  headline: z.string().trim().max(160),
  intro: z.string().trim().max(600),
  bio: z.string().trim().max(6000),
  location: z.string().trim().max(100),
  availability: z.string().trim().max(160),
});

export const skillsSchema = z.object({
  groups: z
    .array(z.object({ title: z.string().trim().min(1).max(60), items: z.array(z.string().trim().min(1).max(40)).max(30) }))
    .max(12),
});

export const experienceSchema = z.object({
  items: z
    .array(
      z.object({
        period: z.string().trim().min(1).max(40),
        role: z.string().trim().min(1).max(100),
        company: z.string().trim().max(100),
        url,
        description: z.string().trim().max(800),
      }),
    )
    .max(30),
});

export const contactSchema = z.object({
  email: z.union([z.literal(""), z.string().email()]),
  avatarUrl: z.string().trim().max(500),
  cvUrl: z.string().trim().max(500),
  socials: z.array(z.object({ label: z.string().trim().min(1).max(30), url: z.string().url() })).max(10),
});

export type Profile = z.infer<typeof profileSchema>;
export type Skills = z.infer<typeof skillsSchema>;
export type Experience = z.infer<typeof experienceSchema>;
export type ContactInfo = z.infer<typeof contactSchema>;

export const settingSchemas = {
  profile: profileSchema,
  skills: skillsSchema,
  experience: experienceSchema,
  contact: contactSchema,
} as const;

export type SettingKey = keyof typeof settingSchemas;
export type SettingValue<K extends SettingKey> = z.infer<(typeof settingSchemas)[K]>;

export const SHARED_SETTING_KEYS: SettingKey[] = ["contact"];

/** Factual defaults only. Empty strings hide the related section until filled in /admin. */
export const settingDefaults: { [K in SettingKey]: SettingValue<K> } = {
  profile: { name: "Trần Văn Bách", headline: "", intro: "", bio: "", location: "", availability: "" },
  skills: { groups: [] },
  experience: { items: [] },
  contact: { email: "", avatarUrl: "", cvUrl: "", socials: [{ label: "GitHub", url: "https://github.com/faker6996" }] },
};

export interface SiteContent {
  profile: Profile;
  skills: Skills;
  experience: Experience;
  contact: ContactInfo;
}
