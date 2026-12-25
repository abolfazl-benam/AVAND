import crypto from "node:crypto";
import { cookies } from "next/headers";
import { query } from "@/lib/db";

const COOKIE_NAME = "moallem_session";

function getSecret(): string {
  return process.env.AUTH_SECRET || "dev-secret-change-me";
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(hash, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function signUserId(userId: string): string {
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(userId)
    .digest("hex");
  return `${userId}.${sig}`;
}

export function verifySignedUserId(value: string): string | null {
  const parts = value.split(".");
  if (parts.length !== 2) return null;
  const [userId, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getSecret())
    .update(userId)
    .digest("hex");
  if (sig.length !== expected.length) return null;
  if (
    !crypto.timingSafeEqual(Buffer.from(sig, "hex"), Buffer.from(expected, "hex"))
  ) {
    return null;
  }
  return userId;
}

export async function setSessionCookie(userId: string) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, signUserId(userId), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export interface CurrentUser {
  id: string;
  full_name: string;
  phone: string;
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(COOKIE_NAME)?.value;
  if (!raw) return null;

  const userId = verifySignedUserId(raw);
  if (!userId) return null;

  const rows = await query<CurrentUser>(
    `select id, full_name, phone from public.profiles where id = $1 limit 1`,
    [userId]
  );
  return rows[0] ?? null;
}