import "server-only";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import {
  createSupabaseAdminClient,
  isSupabaseConfigured,
  StorageConfigError,
} from "@/lib/db/supabaseAdmin";
import type { MusicConfig } from "@/lib/schema/profile";

export const AUDIO_BUCKET = "birthday-audio";
export const MAX_AUDIO_BYTES = 10 * 1024 * 1024; // 10 MB

const LOCAL_AUDIO_DIR = path.join(process.cwd(), "data", "audio");

const ALLOWED_AUDIO_MAP: Record<string, string[]> = {
  mp3: ["audio/mpeg", "audio/mp3", "audio/x-mpeg"],
  wav: ["audio/wav", "audio/x-wav", "audio/wave", "audio/vnd.wave"],
  m4a: ["audio/mp4", "audio/x-m4a", "audio/m4a", "video/mp4"],
  aac: ["audio/aac", "audio/x-aac", "audio/aacp"],
};

export const CONTENT_TYPE_BY_EXT: Record<string, string> = {
  mp3: "audio/mpeg",
  wav: "audio/wav",
  m4a: "audio/mp4",
  aac: "audio/aac",
};

function sanitizeSlugOrKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "profile";
}

export function validateAudioFileMeta(params: {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}): { ok: true; ext: string; normalizedMime: string } | { ok: false; error: string } {
  const extMatch = params.fileName.trim().toLowerCase().match(/\.([a-z0-9]{2,5})$/);
  const ext = extMatch?.[1] ?? "";
  const allowedMimes = ALLOWED_AUDIO_MAP[ext];

  if (!allowedMimes) {
    return {
      ok: false,
      error: "Unsupported file extension. Allowed formats: MP3, WAV, M4A, AAC.",
    };
  }

  const cleanMime = params.mimeType.trim().toLowerCase().split(";")[0];
  if (cleanMime && !allowedMimes.includes(cleanMime)) {
    return {
      ok: false,
      error: `MIME type "${cleanMime}" does not match supported audio formats (MP3, WAV, M4A, AAC).`,
    };
  }

  if (!Number.isFinite(params.sizeBytes) || params.sizeBytes <= 0) {
    return { ok: false, error: "Audio file cannot be empty." };
  }

  if (params.sizeBytes > MAX_AUDIO_BYTES) {
    return {
      ok: false,
      error: "Audio file exceeds the 10 MB size limit.",
    };
  }

  return {
    ok: true,
    ext,
    normalizedMime: CONTENT_TYPE_BY_EXT[ext] ?? "audio/mpeg",
  };
}

let bucketVerified = false;

async function ensureSupabaseAudioBucket(): Promise<void> {
  if (bucketVerified) return;
  const sb = createSupabaseAdminClient();
  const { data: existing, error: getErr } = await sb.storage.getBucket(AUDIO_BUCKET);
  if (!getErr && existing) {
    bucketVerified = true;
    return;
  }

  const { error: createErr } = await sb.storage.createBucket(AUDIO_BUCKET, {
    public: false,
    fileSizeLimit: MAX_AUDIO_BYTES,
    allowedMimeTypes: [
      "audio/mpeg",
      "audio/mp3",
      "audio/wav",
      "audio/x-wav",
      "audio/mp4",
      "audio/x-m4a",
      "audio/aac",
      "audio/x-aac",
    ],
  });

  if (createErr && !createErr.message?.toLowerCase().includes("already")) {
    console.error("[audio] createBucket failed:", createErr.message);
    throw new Error("Could not initialize Supabase audio storage bucket.");
  }
  bucketVerified = true;
}

export function isValidLocalAudioKey(key: string): boolean {
  return /^[a-z0-9-]{2,80}\.(mp3|wav|m4a|aac)$/.test(key);
}

export function isValidSupabaseAudioPath(storagePath: string): boolean {
  return /^profiles\/[a-z0-9-]{1,48}\/[a-z0-9-]{8,80}\.(mp3|wav|m4a|aac)$/.test(
    storagePath
  );
}

export async function prepareAudioUploadTarget(params: {
  profileScope: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}): Promise<{
  storageBackend: "supabase" | "local";
  uploadMethod: "PUT";
  uploadUrl: string;
  storagePath: string;
  normalizedMime: string;
}> {
  const checked = validateAudioFileMeta(params);
  if (!checked.ok) {
    throw new Error(checked.error);
  }

  const scope = sanitizeSlugOrKey(params.profileScope);
  const fileId = crypto.randomUUID().slice(0, 12);

  if (isSupabaseConfigured()) {
    await ensureSupabaseAudioBucket();
    const sb = createSupabaseAdminClient();
    const storagePath = `profiles/${scope}/${fileId}.${checked.ext}`;
    const { data, error } = await sb.storage
      .from(AUDIO_BUCKET)
      .createSignedUploadUrl(storagePath);

    if (error || !data?.signedUrl) {
      console.error("[audio] createSignedUploadUrl failed:", error?.message);
      throw new Error("Failed to prepare Supabase audio upload URL.");
    }

    return {
      storageBackend: "supabase",
      uploadMethod: "PUT",
      uploadUrl: data.signedUrl,
      storagePath,
      normalizedMime: checked.normalizedMime,
    };
  }

  if (process.env.NODE_ENV === "production" || process.env.VERCEL === "1") {
    throw new StorageConfigError(
      "Supabase Storage is required for production audio uploads."
    );
  }

  const localKey = `${scope}-${fileId}.${checked.ext}`;
  return {
    storageBackend: "local",
    uploadMethod: "PUT",
    uploadUrl: `/api/admin/audio/local?key=${encodeURIComponent(localKey)}`,
    storagePath: localKey,
    normalizedMime: checked.normalizedMime,
  };
}

export async function getAudioReadUrl(params: {
  storageBackend: "supabase" | "local";
  storagePath: string;
}): Promise<string | undefined> {
  if (params.storageBackend === "supabase") {
    if (!isSupabaseConfigured() || !isValidSupabaseAudioPath(params.storagePath)) {
      return undefined;
    }
    try {
      const sb = createSupabaseAdminClient();
      const { data, error } = await sb.storage
        .from(AUDIO_BUCKET)
        .createSignedUrl(params.storagePath, 21600);
      if (error || !data?.signedUrl) {
        console.error("[audio] createSignedUrl failed:", error?.message);
        return undefined;
      }
      return data.signedUrl;
    } catch {
      return undefined;
    }
  }

  if (!isValidLocalAudioKey(params.storagePath)) {
    return undefined;
  }
  return `/api/public/audio/local/${encodeURIComponent(params.storagePath)}`;
}

export async function deleteStoredAudio(params: {
  storageBackend: "supabase" | "local";
  storagePath: string;
}): Promise<void> {
  if (params.storageBackend === "supabase") {
    if (!isSupabaseConfigured() || !isValidSupabaseAudioPath(params.storagePath)) {
      return;
    }
    const sb = createSupabaseAdminClient();
    const { error } = await sb.storage
      .from(AUDIO_BUCKET)
      .remove([params.storagePath]);
    if (error) {
      console.error("[audio] delete failed:", error.message);
    }
    return;
  }

  if (!isValidLocalAudioKey(params.storagePath)) return;
  const fullPath = path.join(LOCAL_AUDIO_DIR, params.storagePath);
  await fs.unlink(fullPath).catch(() => undefined);
}

export async function writeLocalAudioFile(
  key: string,
  bytes: Buffer
): Promise<void> {
  if (!isValidLocalAudioKey(key)) {
    throw new Error("Invalid audio file key.");
  }
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_AUDIO_BYTES) {
    throw new Error("Audio size out of allowed bounds.");
  }
  await fs.mkdir(LOCAL_AUDIO_DIR, { recursive: true });
  await fs.writeFile(path.join(LOCAL_AUDIO_DIR, key), bytes);
}

export async function readLocalAudioStats(key: string): Promise<{
  fullPath: string;
  size: number;
  contentType: string;
} | null> {
  if (!isValidLocalAudioKey(key)) return null;
  const fullPath = path.join(LOCAL_AUDIO_DIR, key);
  try {
    const stat = await fs.stat(fullPath);
    const ext = key.split(".").pop() ?? "mp3";
    return {
      fullPath,
      size: stat.size,
      contentType: CONTENT_TYPE_BY_EXT[ext] ?? "application/octet-stream",
    };
  } catch {
    return null;
  }
}

export async function hydrateProfileAudio<
  T extends { musicConfig?: MusicConfig },
>(profile: T): Promise<T> {
  const track = profile.musicConfig?.customTrack;
  if (
    profile.musicConfig?.source !== "upload" ||
    !track?.storagePath ||
    !track?.storageBackend
  ) {
    return profile;
  }

  const playbackUrl = await getAudioReadUrl({
    storageBackend: track.storageBackend,
    storagePath: track.storagePath,
  });

  return {
    ...profile,
    musicConfig: {
      ...profile.musicConfig,
      customTrack: {
        ...track,
        playbackUrl,
      },
    },
  };
}
