import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export class StorageConfigError extends Error {
  public readonly status = 503;
  constructor(message: string) {
    super(message);
    this.name = "StorageConfigError";
  }
}

export class DatabaseQueryError extends Error {
  public readonly code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.name = "DatabaseQueryError";
    this.code = code;
  }
}

function assertServerOnly(): void {
  if (typeof window !== "undefined") {
    throw new Error(
      "Supabase admin client factory cannot be imported or executed in browser code."
    );
  }
}

function cleanEnvValue(raw: string | undefined): string {
  if (!raw) return "";
  const trimmed = raw.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function isSecretSupabaseApiKey(key: string): boolean {
  return key.startsWith("sb_secret_");
}

export function isSupabaseConfigured(): boolean {
  assertServerOnly();
  const url = cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY);
  return Boolean(url && key);
}

export function getSupabaseAdminConfig(): { url: string; key: string } {
  assertServerOnly();
  const url = cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY);

  if (!url || !key) {
    throw new StorageConfigError("Supabase credentials are missing.");
  }

  if (key.startsWith("sb_publishable_")) {
    throw new StorageConfigError(
      "SUPABASE_SERVICE_ROLE_KEY must not be a publishable key."
    );
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw new StorageConfigError("NEXT_PUBLIC_SUPABASE_URL is not a valid URL.");
  }

  if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
    throw new StorageConfigError(
      "NEXT_PUBLIC_SUPABASE_URL must use http or https."
    );
  }

  return { url: parsedUrl.origin, key };
}

/**
 * Wraps fetch so opaque Supabase secret keys (`sb_secret_...`) are sent only in
 * the `apikey` header rather than as a Bearer JWT (`Authorization: Bearer sb_secret_...`),
 * which `@supabase/supabase-js` injects on PostgREST calls and PostgREST rejects (`PGRST301`).
 * Legacy `service_role` JWT keys (`eyJ...`) and explicit distinct bearer tokens are left intact.
 */
export function createSupabaseFetch(
  apiKey: string,
  baseFetch: typeof fetch = fetch
): typeof fetch {
  if (!isSecretSupabaseApiKey(apiKey)) {
    return baseFetch;
  }

  return (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const requestHeaders =
      init?.headers ?? (input instanceof Request ? input.headers : undefined);
    const headers = new Headers(requestHeaders);

    if (!headers.has("apikey")) {
      headers.set("apikey", apiKey);
    }

    if (headers.get("Authorization") === `Bearer ${apiKey}`) {
      headers.delete("Authorization");
    }

    return baseFetch(input, { ...init, headers });
  };
}

export function createSupabaseAdminClient(
  customFetch: typeof fetch = fetch
): SupabaseClient {
  const { url, key } = getSupabaseAdminConfig();

  return createClient(url, key, {
    auth: { persistSession: false },
    global: {
      fetch: createSupabaseFetch(key, customFetch),
    },
  });
}
