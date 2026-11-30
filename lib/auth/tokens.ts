import "server-only";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import { jwtVerify, SignJWT } from "jose";
import { env } from "@/lib/core/env";

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;

export interface AccessClaims {
  sub: string;
  role: "admin";
  name: string;
}

const secret = () => new TextEncoder().encode(env().JWT_SECRET);

export async function signAccessToken(claims: AccessClaims): Promise<string> {
  return new SignJWT({ role: claims.role, name: claims.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setIssuer("my-corner")
    .setExpirationTime(`${ACCESS_TOKEN_TTL_SECONDS}s`)
    .sign(secret());
}

export async function verifyAccessToken(token: string): Promise<AccessClaims | null> {
  try {
    const { payload } = await jwtVerify(token, secret(), { issuer: "my-corner", algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || payload.role !== "admin") return null;
    return { sub: payload.sub, role: "admin", name: String(payload.name ?? "") };
  } catch {
    return null;
  }
}

/** Opaque random token for refresh / password reset. Only its hash is stored. */
export function randomToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export const hashPassword = (plain: string) => bcrypt.hash(plain, 12);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);
