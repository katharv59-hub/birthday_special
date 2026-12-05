import type { PublicProfile } from "@/lib/schema/profile";
import type {
  QuestionTemplate,
  RenderedOption,
  RenderedQuestion,
  SlotName,
} from "@/engine/types";
import { QUESTION_TEMPLATES } from "@/engine/questions/templates";

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seedStr: string): () => number {
  let a = hashSeed(seedStr) || 123456789;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalizePhrase(value: string): string {
  return value.trim().replace(/[.!?]+$/, "");
}

function getPronounMap(pronouns: PublicProfile["pronouns"]) {
  switch (pronouns) {
    case "he":
      return { they: "he", them: "him", their: "his", theyre: "he's" };
    case "she":
      return { they: "she", them: "her", their: "her", theyre: "she's" };
    default:
      return { they: "they", them: "them", their: "their", theyre: "they're" };
  }
}

interface SlotPools {
  name: string;
  nickname: string;
  trait: string[];
  habit: string[];
  insideJoke: string[];
  catchphrase: string[];
  favoriteFood: string[];
  hobby: string[];
  show: string[];
  incident: string[];
}

function buildSlotPools(profile: PublicProfile): SlotPools {
  return {
    name: profile.name.trim(),
    nickname: profile.nickname?.trim() || profile.name.trim(),
    trait: profile.traits.map(normalizePhrase).filter(Boolean),
    habit: profile.habits.map(normalizePhrase).filter(Boolean),
    insideJoke: profile.insideJokes
      .filter((j) => j.safeToTease)
      .map((j) => normalizePhrase(j.text))
      .filter(Boolean),
    catchphrase: profile.catchphrases.map(normalizePhrase).filter(Boolean),
    favoriteFood: profile.favorites.food.map(normalizePhrase).filter(Boolean),
    hobby: profile.favorites.hobbies.map(normalizePhrase).filter(Boolean),
    show: profile.favorites.shows.map(normalizePhrase).filter(Boolean),
    incident: profile.incidents.map(normalizePhrase).filter(Boolean),
  };
}

function containsBlockedTerm(text: string, neverMention: string[]): boolean {
  if (!neverMention.length) return false;
  const lower = text.toLowerCase();
  return neverMention.some((term) => {
    const clean = term.trim().toLowerCase();
    return clean.length > 0 && lower.includes(clean);
  });
}

function fillText(
  raw: string,
  chosenSlots: Partial<Record<SlotName, string>>,
  profile: PublicProfile
): string {
  const p = getPronounMap(profile.pronouns);
  const replacements: Record<string, string> = {
    name: chosenSlots.name ?? profile.name,
    nickname: chosenSlots.nickname ?? (profile.nickname?.trim() || profile.name),
    trait: chosenSlots.trait ?? "",
    habit: chosenSlots.habit ?? "",
    insideJoke: chosenSlots.insideJoke ?? "",
    catchphrase: chosenSlots.catchphrase ?? "",
    favoriteFood: chosenSlots.favoriteFood ?? "",
    hobby: chosenSlots.hobby ?? "",
    show: chosenSlots.show ?? "their favorite show",
    incident: chosenSlots.incident ?? "",
    they: p.they,
    them: p.them,
    their: p.their,
    theyre: p.theyre,
  };

  return raw.replace(/\{([a-zA-Z]+)\}/g, (match, key) => {
    return key in replacements ? replacements[key] : match;
  });
}

function hasSlotValue(pools: SlotPools, slot: SlotName): boolean {
  if (slot === "name") return Boolean(pools.name);
  if (slot === "nickname") return Boolean(pools.nickname);
  return pools[slot].length > 0;
}

function pickSlotValue(
  pools: SlotPools,
  slot: SlotName,
  usedMap: Record<string, Set<string>>,
  rng: () => number
): string | null {
  if (slot === "name") return pools.name;
  if (slot === "nickname") return pools.nickname;

  const list = pools[slot];
  if (!list.length) return null;

  const used = (usedMap[slot] ??= new Set<string>());
  const unused = list.filter((item) => !used.has(item));
  const source = unused.length > 0 ? unused : list;
  const picked = source[Math.floor(rng() * source.length)];
  used.add(picked);
  return picked;
}

function renderTemplate(
  tpl: QuestionTemplate,
  profile: PublicProfile,
  pools: SlotPools,
  usedMap: Record<string, Set<string>>,
  rng: () => number
): RenderedQuestion | null {
  const chosenSlots: Partial<Record<SlotName, string>> = {
    name: pools.name,
    nickname: pools.nickname,
  };
  const usedSlots: SlotName[] = [];

  for (const req of tpl.requires ?? []) {
    const val = pickSlotValue(pools, req, usedMap, rng);
    if (!val) return null;
    chosenSlots[req] = val;
    usedSlots.push(req);
  }

  for (const pref of tpl.prefers ?? []) {
    if (hasSlotValue(pools, pref) && !chosenSlots[pref]) {
      const val = pickSlotValue(pools, pref, usedMap, rng);
      if (val) {
        chosenSlots[pref] = val;
        usedSlots.push(pref);
      }
    }
  }

  const prompt = fillText(tpl.prompt, chosenSlots, profile);
  const subtitle = tpl.subtitle
    ? fillText(tpl.subtitle, chosenSlots, profile)
    : undefined;

  const blockedTerms = profile.boundaries?.neverMention ?? [];
  if (containsBlockedTerm(prompt, blockedTerms)) return null;

  let options: RenderedOption[] | undefined;
  if (tpl.options) {
    options = tpl.options.map((opt) => {
      const rawReaction = Array.isArray(opt.reaction)
        ? opt.reaction[Math.floor(rng() * opt.reaction.length)]
        : opt.reaction;
      return {
        id: opt.id,
        label: fillText(opt.label, chosenSlots, profile),
        reaction: fillText(rawReaction, chosenSlots, profile),
        suspicionDelta: opt.suspicionDelta,
        effect: opt.effect ?? "none",
        callbackValue: opt.callbackValue,
      };
    });

    for (const o of options) {
      if (
        containsBlockedTerm(o.label, blockedTerms) ||
        containsBlockedTerm(o.reaction, blockedTerms)
      ) {
        return null;
      }
    }
  }

  const sliderConfig = tpl.sliderConfig
    ? {
        minLabel: fillText(tpl.sliderConfig.minLabel, chosenSlots, profile),
        maxLabel: fillText(tpl.sliderConfig.maxLabel, chosenSlots, profile),
        lowReaction: fillText(tpl.sliderConfig.lowReaction, chosenSlots, profile),
        midReaction: fillText(tpl.sliderConfig.midReaction, chosenSlots, profile),
        highReaction: fillText(tpl.sliderConfig.highReaction, chosenSlots, profile),
      }
    : undefined;

  return {
    id: tpl.id,
    kind: tpl.kind,
    prompt,
    subtitle,
    options,
    sliderConfig,
    rankItems: tpl.rankItems?.map((item) => fillText(item, chosenSlots, profile)),
    rankReaction: tpl.rankReaction
      ? fillText(tpl.rankReaction, chosenSlots, profile)
      : undefined,
    tags: tpl.tags,
    phase: tpl.phase,
    callbackId: tpl.callbackId,
    usedSlots,
  };
}

export function selectQuestionsForProfile(
  profile: PublicProfile,
  seedOffset = 0
): RenderedQuestion[] {
  const seedKey = `${profile.slug}:${profile.seed || "default"}:${seedOffset}`;
  const rng = createRng(seedKey);
  const pools = buildSlotPools(profile);
  const avoidSet = new Set(profile.boundaries?.avoidTopics ?? []);
  const targetCount = Math.max(3, Math.min(10, profile.questionCount || 5));

  // Filter eligible templates
  const eligible = QUESTION_TEMPLATES.filter((tpl) => {
    if (profile.roastLevel < tpl.minRoast || profile.roastLevel > tpl.maxRoast) {
      return false;
    }
    if (tpl.tags.some((t) => avoidSet.has(t as never))) {
      return false;
    }
    for (const req of tpl.requires ?? []) {
      if (!hasSlotValue(pools, req)) return false;
    }
    return true;
  });

  const phaseOrder: Array<QuestionTemplate["phase"]> =
    targetCount <= 4
      ? ["warmup", "core", "peak", "cooldown"]
      : ["warmup", "core", "core", "peak", "cooldown"];

  const selected: RenderedQuestion[] = [];
  const usedTemplateIds = new Set<string>();
  const usedSlotValues: Record<string, Set<string>> = {};

  const scoreTemplate = (tpl: QuestionTemplate, prev?: RenderedQuestion) => {
    let score = tpl.weight;
    if (tpl.requires && tpl.requires.length > 0) score += 0.9;
    if (tpl.prefers?.some((s) => hasSlotValue(pools, s))) score += 0.35;
    if (prev && prev.kind === tpl.kind) score -= 0.7;
    if (prev && prev.tags.some((tag) => tpl.tags.includes(tag))) score -= 0.4;
    score += rng() * 0.45;
    return score;
  };

  for (let i = 0; i < targetCount; i++) {
    const desiredPhase =
      i < phaseOrder.length
        ? phaseOrder[i]
        : i === targetCount - 1
          ? "cooldown"
          : "core";

    const prev = selected[selected.length - 1];
    let pool = eligible.filter(
      (t) => !usedTemplateIds.has(t.id) && t.phase === desiredPhase
    );
    if (pool.length === 0) {
      pool = eligible.filter((t) => !usedTemplateIds.has(t.id));
    }
    if (pool.length === 0) break;

    pool.sort((a, b) => scoreTemplate(b, prev) - scoreTemplate(a, prev));

    for (const candidate of pool) {
      const rendered = renderTemplate(
        candidate,
        profile,
        pools,
        usedSlotValues,
        rng
      );
      if (rendered) {
        selected.push(rendered);
        usedTemplateIds.add(candidate.id);
        break;
      }
    }
  }

  return selected;
}

export function buildPersonalizedIntroLines(profile: PublicProfile): string[] {
  const alias = profile.nickname?.trim() || profile.name;
  const trait = profile.traits[0];
  const habit = profile.habits[0];

  const lines: string[] = [
    "UNUSUAL ACTIVITY DETECTED.",
    `Subject identified: ${profile.name}${alias !== profile.name ? ` (aka "${alias}")` : ""}.`,
  ];

  if (trait && !containsBlockedTerm(trait, profile.boundaries.neverMention)) {
    lines.push(`Behavioral flag: "${trait}".`);
  } else if (habit && !containsBlockedTerm(habit, profile.boundaries.neverMention)) {
    lines.push(`Pattern logged: ${normalizePhrase(habit)}.`);
  } else {
    lines.push("Suspiciously high birthday-adjacent energy detected.");
  }

  lines.push("Initiating classified investigation...");
  return lines;
}
