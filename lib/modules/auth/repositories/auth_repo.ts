import "server-only";
import { sql, sqlOne } from "@/lib/core/db";
import { iso } from "@/lib/core/mappers";
import type { User, UserWithPassword } from "@/lib/models";

interface UserRow {
  id: number;
  email: string;
  name: string;
  role: "admin";
  is_active: boolean;
  last_login_at: Date | null;
  password_hash: string;
}

const toUser = (r: UserRow): UserWithPassword => ({
  id: r.id,
  email: r.email,
  name: r.name,
  role: r.role,
  isActive: r.is_active,
  lastLoginAt: iso(r.last_login_at),
  passwordHash: r.password_hash,
});

export const publicUser = ({ passwordHash: _hidden, ...user }: UserWithPassword): User => user;

export const authRepo = {
  async userByEmail(email: string): Promise<UserWithPassword | null> {
    const row = await sqlOne<UserRow>(`SELECT * FROM users WHERE lower(email) = lower($1)`, [email]);
    return row ? toUser(row) : null;
  },

  async userById(id: number): Promise<UserWithPassword | null> {
    const row = await sqlOne<UserRow>(`SELECT * FROM users WHERE id = $1`, [id]);
    return row ? toUser(row) : null;
  },

  async touchLogin(id: number): Promise<void> {
    await sql(`UPDATE users SET last_login_at = NOW() WHERE id = $1`, [id]);
  },

  async setPassword(id: number, passwordHash: string): Promise<void> {
    await sql(`UPDATE users SET password_hash = $2 WHERE id = $1`, [id, passwordHash]);
  },

  async insertRefreshToken(userId: number, tokenHash: string, expiresAt: Date): Promise<void> {
    await sql(`INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`, [userId, tokenHash, expiresAt]);
  },

  /** Atomically revoke a valid refresh token and return its owner (single use). */
  async consumeRefreshToken(tokenHash: string): Promise<number | null> {
    const row = await sqlOne<{ user_id: number }>(
      `UPDATE refresh_tokens SET revoked_at = NOW()
       WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > NOW()
       RETURNING user_id`,
      [tokenHash],
    );
    return row?.user_id ?? null;
  },

  /** True when this token was revoked within the last `seconds` (rotation, logout or password change). */
  async refreshTokenRevokedWithin(tokenHash: string, seconds: number): Promise<boolean> {
    const row = await sqlOne<{ recent: boolean }>(
      `SELECT revoked_at > NOW() - make_interval(secs => $2) AS recent FROM refresh_tokens WHERE token_hash = $1`,
      [tokenHash, seconds],
    );
    return row?.recent === true;
  },

  async revokeRefreshToken(tokenHash: string): Promise<void> {
    await sql(`UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1 AND revoked_at IS NULL`, [tokenHash]);
  },

  async revokeAllRefreshTokens(userId: number): Promise<void> {
    await sql(`UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL`, [userId]);
  },

  async deleteExpiredTokens(): Promise<void> {
    await sql(`DELETE FROM refresh_tokens WHERE expires_at < NOW() - INTERVAL '7 days'`);
    await sql(`DELETE FROM password_reset_tokens WHERE expires_at < NOW() - INTERVAL '7 days'`);
  },

  async insertResetToken(userId: number, tokenHash: string, expiresAt: Date): Promise<void> {
    await sql(`UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = $1 AND used_at IS NULL`, [userId]);
    await sql(`INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`, [userId, tokenHash, expiresAt]);
  },

  async consumeResetToken(tokenHash: string): Promise<number | null> {
    const row = await sqlOne<{ user_id: number }>(
      `UPDATE password_reset_tokens SET used_at = NOW()
       WHERE token_hash = $1 AND used_at IS NULL AND expires_at > NOW()
       RETURNING user_id`,
      [tokenHash],
    );
    return row?.user_id ?? null;
  },
};
