import crypto from "crypto";
import net from "net";
import { createClient } from "@supabase/supabase-js";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  misconfigured?: boolean;
}

interface DevBucket {
  count: number;
  resetAt: number;
}

const devBuckets = new Map<string, DevBucket>();

function isProductionRuntime(): boolean {
  return (
    process.env.NODE_ENV === "production" || process.env.VERCEL === "1"
  );
}

function isUpstashConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
  );
}

function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

function parseValidIp(raw: string | null): string | null {
  if (!raw) return null;
  const first = raw.split(",")[0]?.trim();
  if (!first) return null;
  return net.isIP(first) !== 0 ? first : null;
}

/**
 * Resolves a rate-limiting client identifier without blindly trusting
 * arbitrary client-supplied `X-Forwarded-For` headers:
 *
 * - On Vercel (`VERCEL === "1"`): Vercel's edge proxy overwrites
 *   `x-vercel-forwarded-for` (and `x-real-ip`) with the actual client IP.
 *   We validate the extracted address with `net.isIP`.
 * - Outside Vercel: `x-forwarded-for` is ignored because clients can spoof it
 *   freely. `x-real-ip` is used only in local dev or when `TRUST_X_REAL_IP=1`
 *   is explicitly enabled for a trusted reverse proxy.
 * - Fallback: When no trustworthy IP header is present, all unverified callers
 *   share a fixed bucket (`unverified-client`) rather than using unvalidated
 *   header strings, preventing trivial rate-limit bypass via header spoofing.
 *   Limitation: Behind an untrusted proxy without `VERCEL=1` or
 *   `TRUST_X_REAL_IP=1`, unverified callers share one rate-limit bucket.
 */
export function getClientIpHash(request: Request): string {
  let resolvedIp: string | null = null;

  if (process.env.VERCEL === "1") {
    resolvedIp =
      parseValidIp(request.headers.get("x-vercel-forwarded-for")) ??
      parseValidIp(request.headers.get("x-real-ip"));
  } else if (
    process.env.NODE_ENV !== "production" ||
    process.env.TRUST_X_REAL_IP === "1"
  ) {
    resolvedIp = parseValidIp(request.headers.get("x-real-ip"));
  }

  const bucketKey = resolvedIp ?? "unverified-client";
  return crypto.createHash("sha256").update(bucketKey).digest("hex").slice(0, 24);
}

export function validateUpstashPipelinePayload(
  payload: unknown,
  windowSeconds: number
): { count: number; ttlSeconds: number } {
  if (!Array.isArray(payload) || payload.length !== 3) {
    throw new Error("Malformed Upstash pipeline response: expected 3 items.");
  }

  for (const item of payload) {
    if (!item || typeof item !== "object") {
      throw new Error("Malformed Upstash pipeline item.");
    }
    const record = item as { error?: unknown; result?: unknown };
    if (record.error !== undefined && record.error !== null) {
      throw new Error("Upstash pipeline command returned an error.");
    }
  }

  const incrResult = (payload[0] as { result?: unknown }).result;
  const expireResult = (payload[1] as { result?: unknown }).result;
  const ttlResult = (payload[2] as { result?: unknown }).result;

  if (
    typeof incrResult !== "number" ||
    !Number.isSafeInteger(incrResult) ||
    incrResult < 1
  ) {
    throw new Error("Invalid Upstash INCR result.");
  }

  if (expireResult !== 0 && expireResult !== 1) {
    throw new Error("Invalid Upstash EXPIRE result.");
  }

  if (
    typeof ttlResult !== "number" ||
    !Number.isSafeInteger(ttlResult) ||
    ttlResult < 0 ||
    ttlResult > windowSeconds
  ) {
    throw new Error("Invalid Upstash TTL result.");
  }

  return {
    count: incrResult,
    ttlSeconds: Math.max(1, ttlResult),
  };
}

export async function checkUpstashRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
  fetchImpl: typeof fetch = fetch
): Promise<RateLimitResult> {
  const baseUrl = process.env.UPSTASH_REDIS_REST_URL!.replace(/\/+$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN!;

  const res = await fetchImpl(`${baseUrl}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      ["INCR", key],
      ["EXPIRE", key, windowSeconds, "NX"],
      ["TTL", key],
    ]),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error("Rate limit provider HTTP error.");
  }

  const payload = (await res.json()) as unknown;
  const { count, ttlSeconds } = validateUpstashPipelinePayload(
    payload,
    windowSeconds
  );

  return {
    allowed: count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds: ttlSeconds,
  };
}

async function checkSupabaseRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const sb = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );

  const { data, error } = await sb.rpc("check_rate_limit", {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });

  if (error || !data) {
    throw new Error("Shared rate limit check failed.");
  }

  const row = Array.isArray(data) ? data[0] : data;
  const count = Number(row?.current_count ?? 0);
  const retryAfter = Number(row?.retry_after_seconds ?? 0);

  if (
    !Number.isSafeInteger(count) ||
    count < 1 ||
    !Number.isSafeInteger(retryAfter) ||
    retryAfter < 1
  ) {
    throw new Error("Malformed Supabase rate limit response.");
  }

  return {
    allowed: count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds: retryAfter,
  };
}

function checkDevMemoryRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): RateLimitResult {
  const now = Date.now();
  const existing = devBuckets.get(key);

  if (!existing || existing.resetAt <= now) {
    devBuckets.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      retryAfterSeconds: windowSeconds,
    };
  }

  existing.count += 1;
  const retryAfter = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
  return {
    allowed: existing.count <= limit,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSeconds: retryAfter,
  };
}

/**
 * Shared rate limiter:
 * 1. Uses Upstash Redis REST if UPSTASH_REDIS_REST_URL & UPSTASH_REDIS_REST_TOKEN are set.
 * 2. Otherwise uses Supabase Postgres RPC `check_rate_limit` if Supabase is configured.
 * 3. In local development only, falls back to a process-local limiter.
 * 4. In production/Vercel without a shared backend (or on provider failure), fails closed.
 */
export async function checkRateLimit(
  scope: string,
  identifier: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const key = `rl:${scope}:${identifier}`;

  if (isUpstashConfigured()) {
    try {
      return await checkUpstashRateLimit(key, limit, windowSeconds);
    } catch {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: windowSeconds,
        misconfigured: true,
      };
    }
  }

  if (isSupabaseConfigured()) {
    try {
      return await checkSupabaseRateLimit(key, limit, windowSeconds);
    } catch {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: windowSeconds,
        misconfigured: true,
      };
    }
  }

  if (isProductionRuntime()) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: windowSeconds,
      misconfigured: true,
    };
  }

  return checkDevMemoryRateLimit(key, limit, windowSeconds);
}
