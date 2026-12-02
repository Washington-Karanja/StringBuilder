import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

/**
 * Single-user admin auth.
 *
 *   ADMIN_USERNAME / ADMIN_PASSWORD  the one admin login
 *   ADMIN_SESSION_SECRET             optional; signs the session cookie (falls back to the password)
 *
 * The session is an HMAC-signed expiry timestamp in an httpOnly cookie
 * (30 days with "Remember me", otherwise 12 hours / until the browser closes), so
 * changing the password (or the secret) signs everyone out.
 */

export const ADMIN_COOKIE = "admin_session";
const REMEMBER_SECONDS = 60 * 60 * 24 * 30; // "Remember me": 30 days
const SESSION_SECONDS = 60 * 60 * 12; // otherwise: 12 hours, and the cookie ends when the browser closes

function secret(): string | null {
  return process.env["ADMIN_SESSION_SECRET"] || process.env["ADMIN_PASSWORD"] || null;
}

function sign(value: string, key: string): string {
  return createHmac("sha256", key).update(value).digest("hex");
}

/** Constant-time string compare (hashes first so lengths always match). */
function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function isAdminConfigured(): boolean {
  return Boolean(process.env["ADMIN_USERNAME"] && process.env["ADMIN_PASSWORD"]);
}

export function checkCredentials(username: string, password: string): boolean {
  const expectedUser = process.env["ADMIN_USERNAME"];
  const expectedPass = process.env["ADMIN_PASSWORD"];
  if (!expectedUser || !expectedPass) return false;
  // Evaluate both so timing doesn't reveal which one was wrong.
  const userOk = safeEqual(username, expectedUser);
  const passOk = safeEqual(password, expectedPass);
  return userOk && passOk;
}

export function createSessionToken(remember: boolean): { value: string; maxAge: number } {
  const key = secret();
  if (!key) throw new Error("Admin auth is not configured");
  const maxAge = remember ? REMEMBER_SECONDS : SESSION_SECONDS;
  const expires = String(Math.floor(Date.now() / 1000) + maxAge);
  return { value: `${expires}.${sign(expires, key)}`, maxAge };
}

export function verifySessionToken(token: string | undefined): boolean {
  const key = secret();
  if (!token || !key || !isAdminConfigured()) return false;
  const [expires, signature] = token.split(".");
  if (!expires || !signature) return false;
  if (!safeEqual(signature, sign(expires, key))) return false;
  return Number(expires) > Date.now() / 1000;
}

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  return verifySessionToken(store.get(ADMIN_COOKIE)?.value);
}

/** Call at the top of every admin-only server action. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) {
    throw new Error("Not authorised");
  }
}
