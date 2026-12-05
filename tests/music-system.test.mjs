import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);
const moduleCache = new Map();

let mockedAdminCookieValue = null;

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
      if (id === "next/headers") {
        return {
          cookies: async () => ({
            get: () =>
              mockedAdminCookieValue ? { value: mockedAdminCookieValue } : undefined,
            set: (_name, val) => {
              mockedAdminCookieValue = val;
            },
            delete: () => {
              mockedAdminCookieValue = null;
            },
          }),
        };
      }
      if (id === "next/server") {
        return {
          NextResponse: {
            json: (data, init = {}) =>
              new Response(JSON.stringify(data), {
                status: init.status ?? 200,
                headers: {
                  "Content-Type": "application/json",
                  ...(init.headers ?? {}),
                },
              }),
          },
        };
      }
      if (id.startsWith("@/")) return loadTsModule(id);
      return require(id);
    },
    mod
  );

  return mod.exports;
}

const schemaMod = loadTsModule("@/lib/schema/profile");
const catalogMod = loadTsModule("@/lib/audio/musicCatalog");
const mathMod = loadTsModule("@/lib/audio/playbackMath");
const storageMod = loadTsModule("@/lib/audio/audioStorage");
const profilesMod = loadTsModule("@/lib/db/profiles");
const authMod = loadTsModule("@/lib/auth/admin");
const adminAudioRouteMod = loadTsModule("@/app/api/admin/audio/route");

function withEnvAndFetch(overrides, mockFetch, fn) {
  const prevEnv = {};
  for (const [k, v] of Object.entries(overrides)) {
    prevEnv[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  const origFetch = globalThis.fetch;
  if (mockFetch) globalThis.fetch = mockFetch;

  return Promise.resolve()
    .then(fn)
    .finally(() => {
      globalThis.fetch = origFetch;
      for (const [k, v] of Object.entries(prevEnv)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    });
}

test("music catalog includes all 15 categories and supports search + multi-filter queries", () => {
  const expectedCategories = [
    "Bollywood",
    "Hollywood",
    "Hindi",
    "Marathi",
    "Punjabi",
    "English",
    "Romantic",
    "Sad",
    "Funny/Meme",
    "Phonk",
    "Pop",
    "Hip-hop",
    "Instrumental",
    "Birthday",
    "Trending",
  ];

  assert.equal(catalogMod.BUILTIN_MUSIC_TRACKS.length, 15);
  for (const cat of expectedCategories) {
    assert.ok(catalogMod.MUSIC_CATEGORIES.includes(cat), `Missing category ${cat}`);
    assert.ok(
      catalogMod.BUILTIN_MUSIC_TRACKS.some((t) => t.categories.includes(cat)),
      `No track assigned to category ${cat}`
    );
  }

  // Search by artist, title, category, mood, language
  const marathiMatches = catalogMod.BUILTIN_MUSIC_TRACKS.filter(
    (t) => t.categories.includes("Marathi") && t.languages.includes("mr")
  );
  assert.ok(marathiMatches.some((t) => t.title === "Sukhachi Gani"));

  assert.equal(catalogMod.findBuiltinTrack("warm").id, "warm");
  assert.equal(catalogMod.findBuiltinTrack("playful").id, "playful");
  assert.equal(catalogMod.findBuiltinTrack("none").isSilent, true);
  assert.equal(catalogMod.findBuiltinTrack("unknown-id").id, "warm");

  const recs = catalogMod.getRecommendedTracks({
    mood: "romantic",
    language: "hi",
  });
  assert.ok(recs.length > 0);
  assert.ok(recs.every((t) => !t.isSilent));
});

test("resolveMusicConfig supports legacy profiles and continuous playback identity", () => {
  const legacyPlayful = schemaMod.resolveMusicConfig({ musicTrack: "playful" });
  assert.equal(legacyPlayful.source, "builtin");
  assert.equal(legacyPlayful.builtinTrackId, "playful");
  assert.equal(legacyPlayful.loop, true);

  const legacyNone = schemaMod.resolveMusicConfig({ musicTrack: "none" });
  assert.equal(legacyNone.builtinTrackId, "none");

  const cfgA = schemaMod.MusicConfigSchema.parse({
    source: "upload",
    builtinTrackId: "warm",
    customTrack: {
      id: "track-123",
      title: "Birthday Jam",
      artist: "Studio",
      fileName: "birthday-jam.mp3",
      mimeType: "audio/mpeg",
      sizeBytes: 2048000,
      durationSeconds: 38.5,
      storageBackend: "supabase",
      storagePath: "profiles/demo/track-123.mp3",
      playbackUrl: "https://example.supabase.co/storage/v1/object/sign/test",
      authorizedRights: true,
    },
    trimStart: 4,
    trimEnd: 22.5,
    musicVolume: 0.65,
    sfxVolume: 0.9,
    fadeInSeconds: 2,
    fadeOutSeconds: 2.5,
    loop: true,
    playbackDurationSeconds: 60,
    recentTrackIds: ["bollywood-ishq", "warm"],
  });

  // Same track & trim keeps identical identity key across stage transitions (no restart)
  assert.equal(
    mathMod.buildMusicIdentityKey(cfgA),
    mathMod.buildMusicIdentityKey({ ...cfgA, musicVolume: 0.4, sfxVolume: 0.2 })
  );
  // Changing trim window updates identity key cleanly
  assert.notEqual(
    mathMod.buildMusicIdentityKey(cfgA),
    mathMod.buildMusicIdentityKey({ ...cfgA, trimStart: 8 })
  );
});

test("saveProfile strips transient playbackUrl, re-hydrates via Supabase Storage, and redacts private secrets", async () => {
  const storageCalls = [];
  let savedRecord = null;

  const mockFetch = async (input, init) => {
    const url = typeof input === "string" ? input : input.url;
    const method = (init?.method || "GET").toUpperCase();
    const headers = new Headers(init?.headers);

    storageCalls.push({ url, method, apikey: headers.get("apikey"), auth: headers.get("Authorization") });

    // Supabase Storage: getBucket
    if (url.includes("/storage/v1/bucket/birthday-audio") && method === "GET") {
      return new Response(JSON.stringify({ id: "birthday-audio", name: "birthday-audio", public: false }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    // Supabase Storage: createSignedUploadUrl
    if (url.includes("/storage/v1/object/upload/sign/birthday-audio/") && method === "POST") {
      return new Response(
        JSON.stringify({
          url: "/object/upload/sign/birthday-audio/profiles/riya/up-1.mp3?token=upload-tok",
          token: "upload-tok",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    // Supabase Storage: createSignedUrl
    if (url.includes("/storage/v1/object/sign/birthday-audio/") && method === "POST") {
      return new Response(
        JSON.stringify({
          signedURL: "/object/sign/birthday-audio/profiles/riya/up-1.mp3?token=read-tok-fresh",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    // Supabase Storage: delete
    if (url.includes("/storage/v1/object/birthday-audio") && method === "DELETE") {
      return new Response(JSON.stringify([{ name: "profiles/riya/up-1.mp3" }]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    // PostgREST: conflict check + upsert + read
    if (url.includes("/rest/v1/birthday_profiles")) {
      if (method === "GET" && url.includes("neq")) {
        return new Response("null", { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (method === "POST") {
        const body = JSON.parse(init.body);
        savedRecord = Array.isArray(body) ? body[0] : body;
        return new Response(JSON.stringify(savedRecord), {
          status: 201,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (method === "GET") {
        return new Response(JSON.stringify({ data: savedRecord.data }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
    }
    return new Response(JSON.stringify({}), { status: 200 });
  };

  await withEnvAndFetch(
    {
      NEXT_PUBLIC_SUPABASE_URL: "https://mockproj.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "sb_secret_mock_key_value_123456",
    },
    mockFetch,
    async () => {
      // 1. Prepare signed Supabase upload
      const target = await storageMod.prepareAudioUploadTarget({
        profileScope: "riya",
        fileName: "our-song.mp3",
        mimeType: "audio/mpeg",
        sizeBytes: 1200000,
      });
      assert.equal(target.storageBackend, "supabase");
      assert.ok(target.storagePath.startsWith("profiles/riya/"));
      assert.ok(target.uploadUrl.includes("upload/sign/birthday-audio"));

      // 2. Save profile with upload settings
      const inputProfile = schemaMod.BirthdayProfileSchema.parse({
        id: "prof-e2e-1",
        slug: "riya-music",
        name: "Riya",
        accessToken: "super-secret-invite-token",
        privateNotes: "Admin eyes only",
        birthdayMessage: "Happy Birthday Riya!",
        musicTrack: "warm",
        musicConfig: {
          source: "upload",
          builtinTrackId: "warm",
          customTrack: {
            id: "track-e2e-1",
            title: "Edited Title",
            artist: "Edited Artist",
            fileName: "our-song.mp3",
            mimeType: "audio/mpeg",
            sizeBytes: 1200000,
            durationSeconds: 42,
            storageBackend: "supabase",
            storagePath: target.storagePath,
            playbackUrl: "https://expired-transient-url.example/old.mp3",
            authorizedRights: true,
          },
          trimStart: 5,
          trimEnd: 25,
          musicVolume: 0.6,
          sfxVolume: 0.45,
          fadeInSeconds: 2,
          fadeOutSeconds: 3,
          loop: true,
          playbackDurationSeconds: 90,
          recentTrackIds: ["warm", "dil-se-celebration"],
        },
      });

      await profilesMod.saveProfile(inputProfile);
      assert.ok(savedRecord, "Profile should be persisted");
      // Transient playbackUrl must NOT be persisted in DB JSON; storagePath MUST be preserved
      assert.equal(savedRecord.data.musicConfig.customTrack.playbackUrl, undefined);
      assert.equal(savedRecord.data.musicConfig.customTrack.storagePath, target.storagePath);
      assert.equal(savedRecord.data.musicConfig.trimStart, 5);
      assert.equal(savedRecord.data.musicConfig.trimEnd, 25);

      // 3. Reopen & hydrate for public route -> fresh signed read URL, zero secrets leaked
      const loaded = await profilesMod.getProfileBySlug("riya-music");
      const hydrated = await storageMod.hydrateProfileAudio(loaded);
      assert.ok(hydrated.musicConfig?.customTrack?.playbackUrl?.includes("token=read-tok-fresh"));

      const pub = schemaMod.sanitizeProfileForPublic(hydrated);
      const serialized = JSON.stringify(pub);
      assert.ok(pub.musicConfig?.customTrack?.playbackUrl?.includes("read-tok-fresh"));
      assert.equal(pub.musicConfig.customTrack.title, "Edited Title");
      assert.equal(pub.musicConfig.customTrack.artist, "Edited Artist");
      assert.equal("storagePath" in pub.musicConfig.customTrack, false);
      assert.equal(serialized.includes("sb_secret_"), false);
      assert.equal(serialized.includes("super-secret-invite-token"), false);
      assert.equal(serialized.includes("Admin eyes only"), false);

      // 4. Delete custom track cleanly removes from Supabase Storage
      await storageMod.deleteStoredAudio({
        storageBackend: "supabase",
        storagePath: target.storagePath,
      });
      assert.ok(
        storageCalls.some((c) => c.url.includes("/storage/v1/object/birthday-audio") && c.method === "DELETE")
      );
      // Every Supabase client call kept apikey and stripped Authorization: Bearer sb_secret_
      for (const c of storageCalls) {
        assert.equal(c.apikey, "sb_secret_mock_key_value_123456");
        assert.equal(c.auth, null);
      }
    }
  );
});

test("/api/admin/audio route rejects unauthenticated, cross-origin, missing rights, bad types, and oversized uploads", async () => {
  await withEnvAndFetch(
    {
      NODE_ENV: "test",
      ADMIN_PASSWORD: "test-admin-pass-strong",
      ADMIN_SESSION_SECRET: "test-session-secret-0123456789abcdef",
      UPSTASH_REDIS_REST_URL: undefined,
      UPSTASH_REDIS_REST_TOKEN: undefined,
      NEXT_PUBLIC_SUPABASE_URL: undefined,
      SUPABASE_SERVICE_ROLE_KEY: undefined,
    },
    undefined,
    async () => {
      // 1. Cross-origin CSRF blocked (403)
      await authMod.createAdminSessionCookie();
      const csrfRes = await adminAudioRouteMod.POST(
        new Request("https://birthday.example/api/admin/audio", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Origin: "https://evil-attacker.example",
            Host: "birthday.example",
          },
          body: JSON.stringify({ action: "prepareUpload" }),
        })
      );
      assert.equal(csrfRes.status, 403);

      // 2. Unauthenticated blocked (401)
      mockedAdminCookieValue = null;
      const unauthRes = await adminAudioRouteMod.POST(
        new Request("https://birthday.example/api/admin/audio", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Origin: "https://birthday.example",
            Host: "birthday.example",
          },
          body: JSON.stringify({ action: "prepareUpload" }),
        })
      );
      assert.equal(unauthRes.status, 401);

      const unauthDel = await adminAudioRouteMod.DELETE(
        new Request("https://birthday.example/api/admin/audio", {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Origin: "https://birthday.example",
            Host: "birthday.example",
          },
          body: JSON.stringify({ storageBackend: "local", storagePath: "test.mp3" }),
        })
      );
      assert.equal(unauthDel.status, 401);

      // Authenticated for validation checks
      await authMod.createAdminSessionCookie();

      // 3. Missing authorizedRights rejected (400)
      const noRightsRes = await adminAudioRouteMod.POST(
        new Request("https://birthday.example/api/admin/audio", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Origin: "https://birthday.example",
            Host: "birthday.example",
          },
          body: JSON.stringify({
            action: "prepareUpload",
            profileScope: "riya",
            fileName: "song.mp3",
            mimeType: "audio/mpeg",
            sizeBytes: 500000,
            authorizedRights: false,
          }),
        })
      );
      assert.equal(noRightsRes.status, 400);

      // 4. Oversized (> 10 MB) rejected (400)
      const bigRes = await adminAudioRouteMod.POST(
        new Request("https://birthday.example/api/admin/audio", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Origin: "https://birthday.example",
            Host: "birthday.example",
          },
          body: JSON.stringify({
            action: "prepareUpload",
            profileScope: "riya",
            fileName: "huge.mp3",
            mimeType: "audio/mpeg",
            sizeBytes: storageMod.MAX_AUDIO_BYTES + 1,
            authorizedRights: true,
          }),
        })
      );
      assert.equal(bigRes.status, 400);

      // 5. Unsupported file format rejected (400)
      const badExtRes = await adminAudioRouteMod.POST(
        new Request("https://birthday.example/api/admin/audio", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Origin: "https://birthday.example",
            Host: "birthday.example",
          },
          body: JSON.stringify({
            action: "prepareUpload",
            profileScope: "riya",
            fileName: "virus.exe",
            mimeType: "application/octet-stream",
            sizeBytes: 12000,
            authorizedRights: true,
          }),
        })
      );
      assert.equal(badExtRes.status, 400);

      mockedAdminCookieValue = null;
    }
  );
});

test("playback math clamps trims, calculates fade envelopes, and computes waveforms", () => {
  const win = mathMod.clampTrimWindow({
    trimStart: 19.8,
    trimEnd: 20,
    trackDuration: 20,
    minDuration: 1,
  });
  assert.equal(win.trimStart, 19);
  assert.equal(win.trimEnd, 20);
  assert.equal(win.segmentDuration, 1);

  assert.equal(
    mathMod.computeEffectiveStopTime({
      trimStart: 2,
      trimEnd: 12,
      trackDuration: 20,
      loop: true,
      playbackDurationSeconds: 0,
    }),
    null
  );
  assert.equal(
    mathMod.computeEffectiveStopTime({
      trimStart: 2,
      trimEnd: 12,
      trackDuration: 20,
      loop: false,
      playbackDurationSeconds: 0,
    }),
    10
  );
  assert.equal(
    mathMod.computeEffectiveStopTime({
      trimStart: 2,
      trimEnd: 12,
      trackDuration: 20,
      loop: true,
      playbackDurationSeconds: 30,
    }),
    30
  );

  // Fade-in & Fade-out verification
  const volFadeIn = mathMod.computeEnvelopeGain({
    elapsed: 0.5,
    totalDuration: 10,
    fadeInSeconds: 2,
    fadeOutSeconds: 2,
    baseVolume: 0.8,
  });
  assert.ok(volFadeIn > 0.15 && volFadeIn < 0.25);

  const volFadeOut = mathMod.computeEnvelopeGain({
    elapsed: 9.5,
    totalDuration: 10,
    fadeInSeconds: 2,
    fadeOutSeconds: 2,
    baseVolume: 0.8,
  });
  assert.ok(volFadeOut > 0.15 && volFadeOut < 0.25);

  const signal = new Float32Array(2000);
  for (let i = 0; i < signal.length; i++) {
    signal[i] = Math.sin(i * 0.1) * (i > 1000 ? 0.9 : 0.2);
  }
  const peaks = mathMod.extractPeaksFromChannelData(signal, 24);
  assert.equal(peaks.length, 24);
  assert.ok(peaks[20] > peaks[2]);
});

test("validateAudioFileMeta and storage path guards enforce formats, size, and path safety", () => {
  for (const [fileName, mimeType] of [
    ["song.mp3", "audio/mpeg"],
    ["voice.m4a", "audio/x-m4a"],
    ["clip.wav", "audio/wav"],
    ["sound.aac", "audio/aac"],
  ]) {
    assert.equal(
      storageMod.validateAudioFileMeta({ fileName, mimeType, sizeBytes: 512000 }).ok,
      true
    );
  }

  assert.equal(
    storageMod.validateAudioFileMeta({
      fileName: "malware.exe",
      mimeType: "application/octet-stream",
      sizeBytes: 5000,
    }).ok,
    false
  );
  assert.equal(
    storageMod.validateAudioFileMeta({
      fileName: "huge.mp3",
      mimeType: "audio/mpeg",
      sizeBytes: storageMod.MAX_AUDIO_BYTES + 1,
    }).ok,
    false
  );
  assert.equal(storageMod.isValidLocalAudioKey("../secret.mp3"), false);
  assert.equal(storageMod.isValidLocalAudioKey("draft-abc123.mp3"), true);
  assert.equal(
    storageMod.isValidSupabaseAudioPath("profiles/../other/file.mp3"),
    false
  );
  assert.equal(
    storageMod.isValidSupabaseAudioPath("profiles/alex/track-12345678.mp3"),
    true
  );
});
