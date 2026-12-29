import crypto from "crypto";
import fs from "fs";
import path from "path";
import { cookies } from "next/headers";
import type { AdminRole, SessionPayload } from "./types";

export const ADMIN_COOKIE_NAME = "nila_admin_session";
export const CUSTOMER_COOKIE_NAME = "nila_customer_session";

const ADMIN_SESSION_TTL_SEC = 60 * 60 * 12; // 12 hours
const CUSTOMER_SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 days

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  if (process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY.length >= 16) {
    return crypto
      .createHash("sha256")
      .update(`nila-session:${process.env.SUPABASE_SERVICE_ROLE_KEY}`)
      .digest("hex");
  }
  // In local dev without env vars, persist a random secret under .data/.session_secret
  try {
    const dir = path.join(process.cwd(), ".data");
    const secretFile = path.join(dir, ".session_secret");
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    if (fs.existsSync(secretFile)) {
      const existing = fs.readFileSync(secretFile, "utf8").trim();
      if (existing.length >= 32) return existing;
    }
    const generated = crypto.randomBytes(32).toString("hex");
    fs.writeFileSync(secretFile, generated, { mode: 0o600 });
    return generated;
  } catch {
    // Ephemeral fallback for read-only FS
    return crypto
      .createHash("sha256")
      .update(`nila-ephemeral:${process.env.HOSTNAME || "local"}`)
      .digest("hex");
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.startsWith("scrypt$")) return false;
  const parts = storedHash.split("$");
  if (parts.length !== 3) return false;
  const [, salt, originalHex] = parts;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const original = Buffer.from(originalHex, "hex");
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64UrlDecode(input: string): string {
  const pad = 4 - (input.length % 4 || 4);
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat(pad === 4 ? 0 : pad);
  return Buffer.from(normalized, "base64").toString("utf8");
}

export function signSession(payload: Omit<SessionPayload, "exp">, ttlSeconds: number): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const body = base64UrlEncode(JSON.stringify(fullPayload));
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(body)
    .digest();
  return `${body}.${base64UrlEncode(sig)}`;
}

export function verifySession(token: string | undefined | null): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sigB64] = parts;
  try {
    const expected = base64UrlEncode(
      crypto.createHmac("sha256", getSessionSecret()).update(body).digest()
    );
    const a = Buffer.from(sigB64);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const payload = JSON.parse(base64UrlDecode(body)) as SessionPayload;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

function shouldUseSecureCookie(): boolean {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "";
  if (siteUrl.startsWith("https://")) return true;
  if (process.env.VERCEL === "1" || process.env.CLOUDFLARE === "1" || process.env.CF_PAGES === "1") return true;
  return false;
}

export async function setAdminSessionCookie(params: {
  id: string;
  username: string;
  fullName: string;
  role: AdminRole;
  email?: string | null;
}): Promise<void> {
  const token = signSession(
    {
      sub: params.id,
      role: "admin",
      adminRole: params.role,
      name: params.fullName,
      username: params.username,
      email: params.email ?? null,
    },
    ADMIN_SESSION_TTL_SEC
  );
  const store = await cookies();
  store.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: ADMIN_SESSION_TTL_SEC,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: 0,
  });
}

export async function getAdminSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  const session = verifySession(token);
  if (!session || session.role !== "admin") return null;
  return session;
}

export async function setCustomerSessionCookie(params: {
  id: string;
  name: string;
  email: string | null;
}): Promise<void> {
  const token = signSession(
    {
      sub: params.id,
      role: "customer",
      name: params.name,
      email: params.email,
    },
    CUSTOMER_SESSION_TTL_SEC
  );
  const store = await cookies();
  store.set(CUSTOMER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: CUSTOMER_SESSION_TTL_SEC,
  });
}

export async function clearCustomerSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(CUSTOMER_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: 0,
  });
}

export async function getCustomerSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(CUSTOMER_COOKIE_NAME)?.value;
  const session = verifySession(token);
  if (!session || session.role !== "customer") return null;
  return session;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "unknown";
}
