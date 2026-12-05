import crypto from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "bday_admin_session";
const DEV_DEFAULT_PASSWORD = "birthday-admin";

export function isProductionRuntime(): boolean {
  return (
    process.env.NODE_ENV === "production" || process.env.VERCEL === "1"
  );
}

function getConfiguredPassword(): string | null {
  const configured = process.env.ADMIN_PASSWORD?.trim();
  if (configured) return configured;
  if (isProductionRuntime()) return null;
  return DEV_DEFAULT_PASSWORD;
}

function getSessionSecret(): string | null {
  const configured = process.env.ADMIN_SESSION_SECRET?.trim();
  if (configured) return configured;
  if (isProductionRuntime()) return null;

  const devPass = getConfiguredPassword() ?? DEV_DEFAULT_PASSWORD;
  return crypto
    .createHash("sha256")
    .update(`bday-dev-secret:${devPass}`)
    .digest("hex");
}

export function isAdminConfigured(): boolean {
  return Boolean(getConfiguredPassword() && getSessionSecret());
}

export function isUsingDefaultDevPassword(): boolean {
  if (isProductionRuntime()) return false;
  return !process.env.ADMIN_PASSWORD?.trim();
}

export function verifyAdminPassword(candidate: string): boolean {
  const expected = getConfiguredPassword();
  const secret = getSessionSecret();
  if (!expected || !secret || !candidate) return false;

  const hashA = crypto.createHash("sha256").update(candidate).digest();
  const hashB = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function signToken(payload: string): string | null {
  const secret = getSessionSecret();
  if (!secret) return null;
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

function verifyToken(token: string): boolean {
  const secret = getSessionSecret();
  if (!secret) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", secret)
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
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    }),
    "utf8"
  ).toString("base64url");

  const token = signToken(payload);
  if (!token) {
    throw new Error("Admin session signing is not configured.");
  }

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProductionRuntime(),
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  if (!isAdminConfigured()) return false;
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return false;
  return verifyToken(token);
}
