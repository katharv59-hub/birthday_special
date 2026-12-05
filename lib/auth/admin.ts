import crypto from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "bday_admin_session";
const DEV_DEFAULT_PASSWORD = "birthday-admin";

function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD?.trim() || DEV_DEFAULT_PASSWORD;
}

function getSessionSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    crypto
      .createHash("sha256")
      .update(`bday-secret:${getAdminPassword()}`)
      .digest("hex")
  );
}

export function isUsingDefaultDevPassword(): boolean {
  return !process.env.ADMIN_PASSWORD?.trim();
}

export function verifyAdminPassword(candidate: string): boolean {
  const expected = getAdminPassword();
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function signToken(payload: string): string {
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

function verifyToken(token: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

  try {
    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { exp: number };
    return typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}

export async function createAdminSessionCookie(): Promise<void> {
  const payload = Buffer.from(
    JSON.stringify({
      role: "creator",
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
    }),
    "utf8"
  ).toString("base64url");

  const token = signToken(payload);
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return false;
  return verifyToken(token);
}
