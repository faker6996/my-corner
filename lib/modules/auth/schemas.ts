import { z } from "zod";

// bcrypt ignores everything after the first 72 bytes, so a longer password would only look stronger.
// Count bytes, not characters: accented letters take 2–3 bytes in UTF-8.
const password = z
  .string()
  .min(10, "Password must be at least 10 characters")
  .refine((v) => new TextEncoder().encode(v).length <= 72, "Password must be at most 72 bytes");

export const loginSchema = z.object({
  email: z.string().trim().email().max(150),
  password: z.string().min(1).max(200),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email().max(150),
  locale: z.enum(["vi", "en"]).default("vi"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(20).max(200),
  password,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: password,
});
