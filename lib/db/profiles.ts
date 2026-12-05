import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import {
  BirthdayProfileSchema,
  ReactionSchema,
  type BirthdayProfile,
  type Reaction,
} from "@/lib/schema/profile";
import {
  createSupabaseAdminClient,
  DatabaseQueryError,
  isSupabaseConfigured,
  StorageConfigError,
} from "@/lib/db/supabaseAdmin";
import { SAMPLE_PROFILES } from "@/data/sample-profiles";

export { DatabaseQueryError, isSupabaseConfigured, StorageConfigError };

const DATA_DIR = path.join(process.cwd(), "data");
const PROFILES_FILE = path.join(DATA_DIR, "profiles.json");
const REACTIONS_FILE = path.join(DATA_DIR, "reactions.json");

export class DuplicateSlugError extends Error {
  public readonly status = 409;
  constructor(message: string) {
    super(message);
    this.name = "DuplicateSlugError";
  }
}

export function isProductionRuntime(): boolean {
  return (
    process.env.NODE_ENV === "production" || process.env.VERCEL === "1"
  );
}

function assertStorageConfigured(): "supabase" | "local" {
  if (isSupabaseConfigured()) {
    return "supabase";
  }
  if (isProductionRuntime()) {
    throw new StorageConfigError(
      "Persistent database storage is not configured for production."
    );
  }
  return "local";
}

function getSupabaseAdmin() {
  return createSupabaseAdminClient();
}

export function generateAccessToken(): string {
  return crypto.randomBytes(6).toString("base64url");
}

async function readLocalProfiles(): Promise<BirthdayProfile[]> {
  try {
    const raw = await fs.readFile(PROFILES_FILE, "utf8");
    const parsed = JSON.parse(raw) as unknown[];
    return parsed
      .map((item) => BirthdayProfileSchema.safeParse(item))
      .filter((res) => res.success)
      .map((res) => res.data);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") {
      const initial = [...SAMPLE_PROFILES];
      await writeLocalProfiles(initial);
      return initial;
    }
    throw new Error("Failed to read local profiles store.");
  }
}

async function writeLocalProfiles(profiles: BirthdayProfile[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(
    PROFILES_FILE,
    JSON.stringify(profiles, null, 2),
    "utf8"
  );
}

async function readLocalReactions(): Promise<Reaction[]> {
  try {
    const raw = await fs.readFile(REACTIONS_FILE, "utf8");
    const parsed = JSON.parse(raw) as unknown[];
    return parsed
      .map((item) => ReactionSchema.safeParse(item))
      .filter((r) => r.success)
      .map((r) => r.data);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") {
      return [];
    }
    throw new Error("Failed to read local reactions store.");
  }
}

async function writeLocalReactions(reactions: Reaction[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(
    REACTIONS_FILE,
    JSON.stringify(reactions, null, 2),
    "utf8"
  );
}

export async function listProfiles(): Promise<BirthdayProfile[]> {
  const mode = assertStorageConfigured();
  if (mode === "supabase") {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("birthday_profiles")
      .select("data")
      .order("updated_at", { ascending: false });
    if (error) {
      console.error("[db] listProfiles failed:", error.code, error.message);
      throw new DatabaseQueryError("Failed to load profiles.", error.code);
    }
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
  const mode = assertStorageConfigured();
  if (mode === "supabase") {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("birthday_profiles")
      .select("data")
      .eq("id", id)
      .maybeSingle();
    if (error) {
      console.error("[db] getProfileById failed:", error.code, error.message);
      throw new DatabaseQueryError("Failed to load profile.", error.code);
    }
    if (!data) return null;
    const parsed = BirthdayProfileSchema.safeParse(data.data);
    return parsed.success ? parsed.data : null;
  }

  const all = await readLocalProfiles();
  return all.find((p) => p.id === id) ?? null;
}

export async function getProfileBySlug(
  slug: string
): Promise<BirthdayProfile | null> {
  const clean = slug.trim().toLowerCase();
  const mode = assertStorageConfigured();
  if (mode === "supabase") {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("birthday_profiles")
      .select("data")
      .eq("slug", clean)
      .maybeSingle();
    if (error) {
      console.error("[db] getProfileBySlug failed:", error.code, error.message);
      throw new DatabaseQueryError("Failed to load profile.", error.code);
    }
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
  const mode = assertStorageConfigured();
  const now = new Date().toISOString();
  const parsed = BirthdayProfileSchema.parse({
    ...profileInput,
    updatedAt: now,
    createdAt: profileInput.createdAt || now,
  });
  const profile: BirthdayProfile = parsed.musicConfig?.customTrack
    ? {
        ...parsed,
        musicConfig: {
          ...parsed.musicConfig,
          customTrack: {
            ...parsed.musicConfig.customTrack,
            playbackUrl: undefined,
          },
        },
      }
    : parsed;

  if (mode === "supabase") {
    const sb = getSupabaseAdmin();
    const { data: conflict, error: conflictError } = await sb
      .from("birthday_profiles")
      .select("id")
      .eq("slug", profile.slug)
      .neq("id", profile.id)
      .maybeSingle();

    if (conflictError) {
      console.error(
        "[db] saveProfile conflict check failed:",
        conflictError.code,
        conflictError.message
      );
      throw new DatabaseQueryError("Failed to save profile.", conflictError.code);
    }

    if (conflict) {
      throw new DuplicateSlugError(
        `Slug "${profile.slug}" is already used by another profile.`
      );
    }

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

    if (error) {
      if (error.code === "23505") {
        throw new DuplicateSlugError(
          `Slug "${profile.slug}" is already used by another profile.`
        );
      }
      console.error("[db] saveProfile failed:", error.code, error.message);
      throw new DatabaseQueryError("Failed to save profile.", error.code);
    }
    return profile;
  }

  const all = await readLocalProfiles();
  const conflict = all.find(
    (p) => p.slug === profile.slug && p.id !== profile.id
  );
  if (conflict) {
    throw new DuplicateSlugError(
      `Slug "${profile.slug}" is already used by another profile.`
    );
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
  const mode = assertStorageConfigured();
  if (mode === "supabase") {
    const sb = getSupabaseAdmin();
    const { error } = await sb
      .from("birthday_profiles")
      .delete()
      .eq("id", id);
    if (error) {
      console.error("[db] deleteProfile failed:", error.code, error.message);
      throw new DatabaseQueryError("Failed to delete profile.", error.code);
    }
    return;
  }

  const all = await readLocalProfiles();
  await writeLocalProfiles(all.filter((p) => p.id !== id));
}

export async function addReaction(reactionInput: Reaction): Promise<Reaction> {
  const mode = assertStorageConfigured();
  const reaction = ReactionSchema.parse(reactionInput);

  if (mode === "supabase") {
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
    if (error) {
      console.error("[db] addReaction failed:", error.code, error.message);
      throw new DatabaseQueryError("Failed to save reaction.", error.code);
    }
    return reaction;
  }

  const all = await readLocalReactions();
  await writeLocalReactions([reaction, ...all]);
  return reaction;
}

export async function listReactions(profileId?: string): Promise<Reaction[]> {
  const mode = assertStorageConfigured();
  if (mode === "supabase") {
    const sb = getSupabaseAdmin();
    let query = sb
      .from("birthday_reactions")
      .select("*")
      .order("created_at", { ascending: false });
    if (profileId) query = query.eq("profile_id", profileId);
    const { data, error } = await query;
    if (error) {
      console.error("[db] listReactions failed:", error.code, error.message);
      throw new DatabaseQueryError("Failed to load reactions.", error.code);
    }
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
