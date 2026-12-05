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

const schemaMod = loadTsModule("@/lib/schema/profile");
const catsMod = loadTsModule("@/lib/cats/memeCats");

test("all 9 meme cat transparent WebP stickers exist and are non-empty WebP assets", () => {
  const expected = [
    "happy",
    "crying",
    "judging",
    "shocked",
    "smug",
    "pleading",
    "laughing",
    "angry",
    "blushing",
  ];

  assert.equal(catsMod.CAT_STICKER_LIST.length, 9);

  for (const expr of expected) {
    const meta = catsMod.getCatStickerMeta(expr);
    assert.equal(meta.expression, expr);
    const absPath = path.resolve("public", meta.src.replace(/^\//, ""));
    assert.ok(fs.existsSync(absPath), `Missing sticker asset: ${absPath}`);
    const header = fs.readFileSync(absPath).subarray(0, 12);
    assert.equal(header.subarray(0, 4).toString("ascii"), "RIFF");
    assert.equal(header.subarray(8, 12).toString("ascii"), "WEBP");
  }
});

test("resolveCatConfig defaults cleanly and sanitizeProfileForPublic preserves catConfig", () => {
  const fallback = schemaMod.resolveCatConfig(undefined);
  assert.equal(fallback.enabled, true);
  assert.equal(fallback.reactionStyle, "auto");

  const profile = schemaMod.BirthdayProfileSchema.parse({
    id: "prof-cats",
    slug: "cat-test",
    name: "Riya",
    accessToken: "secret-cat-token-123",
    birthdayMessage: "Happy Birthday Riya!",
    catConfig: {
      enabled: true,
      reactionStyle: "custom",
      stageOverrides: {
        opening: "smug",
        noEscalation: "angry",
        surprise: "laughing",
        celebration: "blushing",
      },
    },
  });

  const pub = schemaMod.sanitizeProfileForPublic(profile);
  assert.equal(pub.catConfig?.enabled, true);
  assert.equal(pub.catConfig?.reactionStyle, "custom");
  assert.equal(pub.catConfig?.stageOverrides?.opening, "smug");
  assert.equal(pub.catConfig?.stageOverrides?.celebration, "blushing");
});

test("resolveContextualCatSticker adapts to dialogue sentiment, stages, and NO-click escalation", () => {
  const autoCfg = { enabled: true, reactionStyle: "auto" };

  assert.equal(
    catsMod.resolveContextualCatSticker({
      catConfig: autoCfg,
      mood: "funny",
      stage: "catShow",
      dialogueText: "HAHAHA wait till you read this joke 😂",
    }),
    "laughing"
  );

  assert.equal(
    catsMod.resolveContextualCatSticker({
      catConfig: autoCfg,
      mood: "emotional",
      stage: "catShow",
      dialogueText: "I'm honestly so emotional and proud of you 😭",
    }),
    "crying"
  );

  assert.equal(
    catsMod.resolveContextualCatSticker({
      catConfig: autoCfg,
      mood: "cute",
      stage: "catShow",
      dialogueText: "Pretty please say you love it 🥺",
    }),
    "pleading"
  );

  assert.equal(
    catsMod.resolveContextualCatSticker({
      catConfig: autoCfg,
      mood: "cute",
      stage: "catShow",
      dialogueText: "WAIT WHAT?! Plot twist incoming 😱",
    }),
    "shocked"
  );

  assert.equal(
    catsMod.resolveContextualCatSticker({
      catConfig: autoCfg,
      mood: "romantic",
      stage: "catShow",
      dialogueText: "You're my favorite person ❤️",
    }),
    "blushing"
  );

  // NO-click escalation in opening stage
  assert.equal(
    catsMod.resolveContextualCatSticker({
      catConfig: autoCfg,
      mood: "cute",
      stage: "opening",
      noClicks: 1,
    }),
    "judging"
  );
  assert.equal(
    catsMod.resolveContextualCatSticker({
      catConfig: autoCfg,
      mood: "cute",
      stage: "opening",
      noClicks: 3,
    }),
    "crying"
  );
  assert.equal(
    catsMod.resolveContextualCatSticker({
      catConfig: autoCfg,
      mood: "cute",
      stage: "opening",
      noClicks: 5,
    }),
    "angry"
  );

  // Custom stage overrides take precedence
  const customCfg = {
    enabled: true,
    reactionStyle: "custom",
    stageOverrides: {
      opening: "smug",
      noEscalation: "judging",
      surprise: "shocked",
      celebration: "happy",
    },
  };
  assert.equal(
    catsMod.resolveContextualCatSticker({
      catConfig: customCfg,
      mood: "emotional",
      stage: "celebration",
      candlesExtinguished: true,
    }),
    "happy"
  );
});
