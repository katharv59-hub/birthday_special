import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";
import {
  BirthdayProfileSchema,
  ReactionSchema,
  type BirthdayProfile,
  type Reaction,
} from "@/lib/schema/profile";
import { SAMPLE_PROFILES } from "@/data/sample-profiles";

const DATA_DIR = path.join(process.cwd(), "data");
const PROFILES_FILE = path.join(DATA_DIR, "profiles.json");
const REACTIONS_FILE = path.join(DATA_DIR, "reactions.json");

let memoryProfiles: BirthdayProfile[] | null = null;
let memoryReactions: Reaction[] | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return createClient(url, key, { auth: { persistSession: false } });
}

export function generateAccessToken(): string {
  return crypto.randomBytes(6).toString("base64url");
}

async function readLocalProfiles(): Promise<BirthdayProfile[]> {
  if (memoryProfiles) return memoryProfiles;
  try {
    const raw = await fs.readFile(PROFILES_FILE, "utf8");
    const parsed = JSON.parse(raw) as unknown[];
    const valid = parsed
      .map((item) => BirthdayProfileSchema.safeParse(item))
      .filter((res) => res.success)
      .map((res) => res.data);
    if (valid.length > 0) {
      memoryProfiles = valid;
      return valid;
    }
  } catch {
    // Initialize with sample profiles
  }

  memoryProfiles = [...SAMPLE_PROFILES];
  await writeLocalProfiles(memoryProfiles);
  return memoryProfiles;
}

async function writeLocalProfiles(profiles: BirthdayProfile[]): Promise<void> {
  memoryProfiles = profiles;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(
      PROFILES_FILE,
      JSON.stringify(profiles, null, 2),
      "utf8"
    );
  } catch {
    // On read-only serverless FS, keep in-memory fallback
  }
}

async function readLocalReactions(): Promise<Reaction[]> {
  if (memoryReactions) return memoryReactions;
  try {
    const raw = await fs.readFile(REACTIONS_FILE, "utf8");
    const parsed = JSON.parse(raw) as unknown[];
    const valid = parsed
      .map((item) => ReactionSchema.safeParse(item))
      .filter((r) => r.success)
      .map((r) => r.data);
    memoryReactions = valid;
    return valid;
  } catch {
    memoryReactions = [];
    return [];
  }
}

async function writeLocalReactions(reactions: Reaction[]): Promise<void> {
  memoryReactions = reactions;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(
      REACTIONS_FILE,
      JSON.stringify(reactions, null, 2),
      "utf8"
    );
  } catch {
    // ignore read-only FS
  }
}

export async function listProfiles(): Promise<BirthdayProfile[]> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("birthday_profiles")
      .select("data")
      .order("updated_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? [])
      .map((row) => BirthdayProfileSchema.safeParse(row.data))
      .filter((r) => r.success)
      .map((r) => r.data);
  }

  return readLocalProfiles();
}

export async function getProfileById(
  id: string
): Promise<BirthdayProfile | null> {
  const all = await listProfiles();
  return all.find((p) => p.id === id) ?? null;
}

export async function getProfileBySlug(
  slug: string
): Promise<BirthdayProfile | null> {
  const clean = slug.trim().toLowerCase();
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("birthday_profiles")
      .select("data")
      .eq("slug", clean)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    const parsed = BirthdayProfileSchema.safeParse(data.data);
    return parsed.success ? parsed.data : null;
  }

  const all = await readLocalProfiles();
  return all.find((p) => p.slug === clean) ?? null;
}

export async function saveProfile(
  profileInput: BirthdayProfile
): Promise<BirthdayProfile> {
  const now = new Date().toISOString();
  const profile = BirthdayProfileSchema.parse({
    ...profileInput,
    updatedAt: now,
    createdAt: profileInput.createdAt || now,
  });

  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { error } = await sb.from("birthday_profiles").upsert(
      {
        id: profile.id,
        slug: profile.slug,
        access_token: profile.accessToken,
        status: profile.status,
        data: profile,
        updated_at: now,
      },
      { onConflict: "id" }
    );
    if (error) throw new Error(error.message);
    return profile;
  }

  const all = await readLocalProfiles();
  const conflict = all.find(
    (p) => p.slug === profile.slug && p.id !== profile.id
  );
  if (conflict) {
    throw new Error(`Slug "${profile.slug}" is already used by another profile.`);
  }

  const existsIdx = all.findIndex((p) => p.id === profile.id);
  const next =
    existsIdx >= 0
      ? all.map((p, i) => (i === existsIdx ? profile : p))
      : [profile, ...all];
  await writeLocalProfiles(next);
  return profile;
}

export async function deleteProfile(id: string): Promise<void> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { error } = await sb
      .from("birthday_profiles")
      .delete()
      .eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }

  const all = await readLocalProfiles();
  await writeLocalProfiles(all.filter((p) => p.id !== id));
}

export async function addReaction(reactionInput: Reaction): Promise<Reaction> {
  const reaction = ReactionSchema.parse(reactionInput);

  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    const { error } = await sb.from("birthday_reactions").insert({
      id: reaction.id,
      profile_id: reaction.profileId,
      profile_slug: reaction.profileSlug,
      emoji: reaction.emoji,
      message: reaction.message ?? null,
      suspicion_score: reaction.suspicionScore ?? null,
      game_outcome: reaction.gameOutcome ?? null,
      created_at: reaction.createdAt,
    });
    if (error) throw new Error(error.message);
    return reaction;
  }

  const all = await readLocalReactions();
  await writeLocalReactions([reaction, ...all]);
  return reaction;
}

export async function listReactions(profileId?: string): Promise<Reaction[]> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin();
    let query = sb
      .from("birthday_reactions")
      .select("*")
      .order("created_at", { ascending: false });
    if (profileId) query = query.eq("profile_id", profileId);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => ({
      id: r.id,
      profileId: r.profile_id,
      profileSlug: r.profile_slug,
      emoji: r.emoji,
      message: r.message ?? undefined,
      suspicionScore: r.suspicion_score ?? undefined,
      gameOutcome: r.game_outcome ?? undefined,
      createdAt: r.created_at,
    }));
  }

  const all = await readLocalReactions();
  return profileId ? all.filter((r) => r.profileId === profileId) : all;
}
