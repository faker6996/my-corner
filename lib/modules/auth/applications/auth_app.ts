import "server-only";
import { env } from "@/lib/core/env";
import { sendMail } from "@/lib/core/mail";
import { AppError, badRequest, unauthorized } from "@/lib/http/errors";
import {
  hashPassword,
  hashToken,
  randomToken,
  REFRESH_TOKEN_TTL_SECONDS,
  signAccessToken,
  verifyPassword,
} from "@/lib/auth/tokens";
import type { User } from "@/lib/models";
import { authRepo, publicUser } from "../repositories/auth_repo";

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

/**
 * Two tabs share one cookie jar but not one JavaScript context, so both can refresh with the same
 * token. The loser arrives within this window; it gets ROTATED instead of a plain 401 so the route
 * does not clear the cookies the winner has just received. No token is ever issued for it.
 */
const ROTATION_GRACE_SECONDS = 10;

// Equalises timing between "unknown email" and "wrong password".
const DUMMY_HASH = "$2b$12$Vv3BYt3du2V6.7GBtgWxeO.4oLcQzxkSq4JirbgZAkQrOtEJRY4kC";

export interface IssuedSession {
  user: User;
  accessToken: string;
  refreshToken: string;
}

async function issue(user: User): Promise<IssuedSession> {
  const refreshToken = randomToken();
  await authRepo.insertRefreshToken(user.id, hashToken(refreshToken), new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000));
  const accessToken = await signAccessToken({ sub: String(user.id), role: user.role, name: user.name });
  return { user, accessToken, refreshToken };
}

export const authApp = {
  async login(email: string, password: string): Promise<IssuedSession> {
    const user = await authRepo.userByEmail(email);
    const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !valid || !user.isActive) throw unauthorized("Invalid email or password");
    await authRepo.touchLogin(user.id);
    void authRepo.deleteExpiredTokens();
    return issue(publicUser(user));
  },

  /** Rotate a refresh token. Each token can be used exactly once. */
  async refresh(refreshToken: string): Promise<IssuedSession> {
    const tokenHash = hashToken(refreshToken);
    const userId = await authRepo.consumeRefreshToken(tokenHash);
    if (!userId) {
      if (await authRepo.refreshTokenRevokedWithin(tokenHash, ROTATION_GRACE_SECONDS)) {
        throw new AppError("ROTATED", "Session was just renewed");
      }
      throw unauthorized("Session expired");
    }
    const user = await authRepo.userById(userId);
    if (!user?.isActive) throw unauthorized("Session expired");
    return issue(publicUser(user));
  },

  async logout(refreshToken: string | undefined): Promise<void> {
    if (refreshToken) await authRepo.revokeRefreshToken(hashToken(refreshToken));
  },

  async me(userId: number): Promise<User> {
    const user = await authRepo.userById(userId);
    if (!user?.isActive) throw unauthorized();
    return publicUser(user);
  },

  /** Always resolves, so the response never reveals whether the email exists. */
  async requestPasswordReset(email: string, locale: string): Promise<void> {
    const user = await authRepo.userByEmail(email);
    if (!user?.isActive) return;
    const token = randomToken();
    await authRepo.insertResetToken(user.id, hashToken(token), new Date(Date.now() + RESET_TOKEN_TTL_MS));
    const link = `${env().SITE_URL}/${locale}/reset-password?token=${token}`;
    await sendMail({
      to: user.email,
      subject: "my-corner — đặt lại mật khẩu / reset password",
      text: `Mở liên kết sau trong 60 phút để đặt lại mật khẩu:\nOpen this link within 60 minutes to reset your password:\n\n${link}`,
    });
  },

  async resetPassword(token: string, password: string): Promise<void> {
    const userId = await authRepo.consumeResetToken(hashToken(token));
    if (!userId) throw badRequest("This reset link is invalid or has expired");
    await authRepo.setPassword(userId, await hashPassword(password));
    await authRepo.revokeAllRefreshTokens(userId);
  },

  async changePassword(userId: number, currentPassword: string, newPassword: string): Promise<void> {
    const user = await authRepo.userById(userId);
    if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) throw badRequest("Current password is incorrect");
    await authRepo.setPassword(userId, await hashPassword(newPassword));
    await authRepo.revokeAllRefreshTokens(userId);
  },
};
