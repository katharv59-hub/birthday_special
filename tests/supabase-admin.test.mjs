/**
 * Mocked unit tests for Supabase admin client initialization, `sb_secret_` and
 * legacy JWT header handling, profile/reaction loading, `check_rate_limit` RPC,
 * and fail-closed error handling.
 *
 * NOTE: These tests mock network transport (`globalThis.fetch`); live Supabase
 * connectivity can only be verified against an active deployment environment.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);
const moduleCache = new Map();

function loadTsModule(relOrAlias) {
  let rel = relOrAlias.startsWith("@/") ? relOrAlias.slice(2) : relOrAlias;
  if (!rel.endsWith(".ts") && !rel.endsWith(".tsx")) {
    if (fs.existsSync(path.resolve(rel + ".tsx"))) rel += ".tsx";
    else if (fs.existsSync(path.resolve(rel + ".ts"))) rel += ".ts";
  }

  const abs = path.resolve(rel);
  if (moduleCache.has(abs)) return moduleCache.get(abs).exports;

  const source = fs.readFileSync(abs, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;

  const mod = { exports: {} };
  moduleCache.set(abs, mod);

  const executor = new Function("exports", "require", "module", transpiled);
  executor(
    mod.exports,
    (id) => {
      if (id === "server-only") return {};
      if (id.startsWith("@/")) return loadTsModule(id);
      return require(id);
    },
    mod
  );

  return mod.exports;
}

const adminMod = loadTsModule("@/lib/db/supabaseAdmin");
const profilesMod = loadTsModule("@/lib/db/profiles");
const rateLimitMod = loadTsModule("@/lib/security/rateLimit");

function withEnv(overrides, fn) {
  const prev = {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
    NODE_ENV: process.env.NODE_ENV,
  };

  for (const [k, v] of Object.entries(overrides)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }

  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const [k, v] of Object.entries(prev)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    });
}

test("1. sb_secret_ key preserves apikey and strips injected Authorization Bearer header", async () => {
  const secretKey = "sb_secret_test_key_value";
  const seen = [];
  const wrapped = adminMod.createSupabaseFetch(secretKey, async (input, init) => {
    seen.push(Object.fromEntries(new Headers(init?.headers).entries()));
    return new Response("{}", { status: 200 });
  });

  await wrapped("https://example.supabase.co/rest/v1/birthday_profiles", {
    headers: {
      apikey: secretKey,
      Authorization: `Bearer ${secretKey}`,
    },
  });

  assert.equal(seen[0].apikey, secretKey);
  assert.equal(seen[0].authorization, undefined);
});

test("2. Legacy eyJ... service_role JWT preserves both apikey and Authorization Bearer", async () => {
  const legacyJwt =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.sig";
  const origFetch = globalThis.fetch;
  let captured = null;

  globalThis.fetch = async (_input, init) => {
    captured = Object.fromEntries(new Headers(init?.headers).entries());
    return new Response(JSON.stringify([]), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  try {
    await withEnv(
      {
        NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: legacyJwt,
        NODE_ENV: "production",
      },
      async () => {
        const list = await profilesMod.listProfiles();
        assert.deepEqual(list, []);
      }
    );

    assert.equal(captured.apikey, legacyJwt);
    assert.equal(captured.authorization, `Bearer ${legacyJwt}`);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("3. Explicit distinct Bearer token is preserved even with sb_secret_ key", async () => {
  const secretKey = "sb_secret_test_key_value";
  let seenAuth = null;

  const wrapped = adminMod.createSupabaseFetch(secretKey, async (_input, init) => {
    seenAuth = new Headers(init?.headers).get("Authorization");
    return new Response("{}", { status: 200 });
  });

  await wrapped("https://example.supabase.co/rest/v1/test", {
    headers: { Authorization: "Bearer user-session-jwt-123" },
  });

  assert.equal(seenAuth, "Bearer user-session-jwt-123");
});

test("4. Rejects sb_publishable_ keys in getSupabaseAdminConfig()", async () => {
  await withEnv(
    {
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "sb_publishable_wrong_key_123",
    },
    () => {
      assert.throws(
        () => adminMod.getSupabaseAdminConfig(),
        (err) =>
          err instanceof adminMod.StorageConfigError &&
          err.message.includes("publishable")
      );
    }
  );
});

test("5. Missing environment variables fail closed with StorageConfigError", async () => {
  await withEnv(
    {
      NEXT_PUBLIC_SUPABASE_URL: undefined,
      SUPABASE_SERVICE_ROLE_KEY: undefined,
      NODE_ENV: "production",
    },
    async () => {
      assert.equal(adminMod.isSupabaseConfigured(), false);
      assert.throws(
        () => adminMod.getSupabaseAdminConfig(),
        (err) => err instanceof adminMod.StorageConfigError
      );
      await assert.rejects(
        () => profilesMod.listProfiles(),
        (err) => err instanceof adminMod.StorageConfigError
      );
    }
  );
});

test("6. Invalid Supabase URL rejects with StorageConfigError", async () => {
  await withEnv(
    {
      NEXT_PUBLIC_SUPABASE_URL: "not-a-valid-url",
      SUPABASE_SERVICE_ROLE_KEY: "sb_secret_test_key_value",
    },
    () => {
      assert.throws(
        () => adminMod.getSupabaseAdminConfig(),
        (err) =>
          err instanceof adminMod.StorageConfigError &&
          err.message.includes("valid URL")
      );
    }
  );

  await withEnv(
    {
      NEXT_PUBLIC_SUPABASE_URL: "ftp://example.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "sb_secret_test_key_value",
    },
    () => {
      assert.throws(
        () => adminMod.getSupabaseAdminConfig(),
        (err) =>
          err instanceof adminMod.StorageConfigError &&
          err.message.includes("http or https")
      );
    }
  );
});

test("7 & 8. listProfiles(), listReactions(), and check_rate_limit RPC work cleanly with sb_secret_", async () => {
  const secretKey = "sb_secret_test_key_value";
  const origFetch = globalThis.fetch;
  const requests = [];

  globalThis.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input.url;
    const headers = Object.fromEntries(new Headers(init?.headers).entries());
    const body = typeof init?.body === "string" ? init.body : undefined;
    requests.push({ url, headers, body });

    if (url.includes("/rest/v1/birthday_profiles")) {
      return new Response(
        JSON.stringify([
          {
            data: {
              id: "11111111-1111-4111-8111-111111111111",
              slug: "aria",
              accessToken: "tok12345",
              name: "Aria",
              birthdayMessage: "Happy Birthday!",
            },
          },
        ]),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    if (url.includes("/rest/v1/birthday_reactions")) {
      return new Response(
        JSON.stringify([
          {
            id: "r1",
            profile_id: "11111111-1111-4111-8111-111111111111",
            profile_slug: "aria",
            emoji: "💗",
            message: "So cute!",
            created_at: "2026-12-06T00:00:00Z",
          },
        ]),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    if (url.includes("/rest/v1/rpc/check_rate_limit")) {
      return new Response(
        JSON.stringify([{ current_count: 2, retry_after_seconds: 895 }]),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    return new Response("{}", { status: 404 });
  };

  try {
    await withEnv(
      {
        NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: secretKey,
        UPSTASH_REDIS_REST_URL: undefined,
        UPSTASH_REDIS_REST_TOKEN: undefined,
        NODE_ENV: "production",
      },
      async () => {
        const profiles = await profilesMod.listProfiles();
        assert.equal(profiles.length, 1);
        assert.equal(profiles[0].slug, "aria");

        const reactions = await profilesMod.listReactions();
        assert.equal(reactions.length, 1);
        assert.equal(reactions[0].emoji, "💗");

        const rl = await rateLimitMod.checkRateLimit("admin-auth", "ip-hash", 5, 900);
        assert.equal(rl.allowed, true);
        assert.equal(rl.remaining, 3);
        assert.equal(rl.retryAfterSeconds, 895);

        assert.equal(requests.length, 3);
        for (const req of requests) {
          assert.equal(req.headers.apikey, secretKey);
          assert.equal(req.headers.authorization, undefined);
        }

        const rpcBody = JSON.parse(requests[2].body);
        assert.equal(rpcBody.p_key, "rl:admin-auth:ip-hash");
        assert.equal(rpcBody.p_limit, 5);
        assert.equal(rpcBody.p_window_seconds, 900);
      }
    );
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("9 & 10. Invalid credentials / PGRST301 throw DatabaseQueryError and fail-close rate limiting", async () => {
  const origFetch = globalThis.fetch;

  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({ code: "PGRST301", message: "Invalid JWT" }),
      { status: 401, headers: { "Content-Type": "application/json" } }
    );

  try {
    await withEnv(
      {
        NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "sb_secret_invalid_key_123",
        UPSTASH_REDIS_REST_URL: undefined,
        UPSTASH_REDIS_REST_TOKEN: undefined,
        NODE_ENV: "production",
      },
      async () => {
        await assert.rejects(
          () => profilesMod.listProfiles(),
          (err) =>
            err instanceof adminMod.DatabaseQueryError &&
            err.code === "PGRST301" &&
            !err.message.includes("sb_secret_")
        );

        await assert.rejects(
          () => profilesMod.listReactions(),
          (err) =>
            err instanceof adminMod.DatabaseQueryError &&
            err.code === "PGRST301"
        );

        const rl = await rateLimitMod.checkRateLimit("admin-auth", "ip-hash", 5, 900);
        assert.equal(rl.allowed, false);
        assert.equal(rl.misconfigured, true);
      }
    );
  } finally {
    globalThis.fetch = origFetch;
  }
});
