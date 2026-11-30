import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { notFound } from "@/lib/http/errors";
import { ok, route } from "@/lib/http/handler";
import { readJson, readQuery } from "@/lib/http/request";
import { settingSchemas, type SettingKey } from "@/lib/models/settings";
import { settingsApp } from "@/lib/modules/settings/applications/settings_app";

const localeQuery = z.object({ locale: z.enum(["vi", "en"]).default("vi") });

function settingKey(value: string): SettingKey {
  if (!(value in settingSchemas)) throw notFound("Unknown setting");
  return value as SettingKey;
}

type Params = { key: string };

export const GET = route<Params>(async (req, { params }) => {
  await requireAdmin(req);
  const key = settingKey((await params).key);
  const { locale } = readQuery(req, localeQuery);
  return ok((await settingsApp.forAdmin(locale))[key]);
});

export const PUT = route<Params>(async (req, { params }) => {
  await requireAdmin(req);
  const key = settingKey((await params).key);
  const { locale } = readQuery(req, localeQuery);
  return ok(await settingsApp.save(key, locale, await readJson(req, z.unknown())));
});
