import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import { assertSameOrigin } from "@/lib/security/origin";
import { checkRateLimit, getClientIpHash } from "@/lib/security/rateLimit";
import { StorageConfigError } from "@/lib/db/supabaseAdmin";
import {
  deleteStoredAudio,
  getAudioReadUrl,
  MAX_AUDIO_BYTES,
  prepareAudioUploadTarget,
} from "@/lib/audio/audioStorage";

const PrepareUploadSchema = z.object({
  action: z.literal("prepareUpload"),
  profileScope: z.string().trim().min(1).max(60),
  fileName: z.string().trim().min(1).max(160),
  mimeType: z.string().trim().max(80).default(""),
  sizeBytes: z.number().int().min(1).max(MAX_AUDIO_BYTES),
  authorizedRights: z.literal(true, {
    message: "Please confirm you are authorized to use this audio.",
  }),
});

const SignReadSchema = z.object({
  action: z.literal("signRead"),
  storageBackend: z.enum(["supabase", "local"]),
  storagePath: z.string().trim().min(1).max(300),
});

const AudioPostSchema = z.discriminatedUnion("action", [
  PrepareUploadSchema,
  SignReadSchema,
]);

const DeleteAudioSchema = z.object({
  storageBackend: z.enum(["supabase", "local"]),
  storagePath: z.string().trim().min(1).max(300),
});

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ipHash = getClientIpHash(request);
  const rl = await checkRateLimit("admin-audio-upload", ipHash, 20, 300);
  if (rl.misconfigured) {
    return NextResponse.json(
      { error: "Rate limiting is unavailable." },
      { status: 503 }
    );
  }
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many audio upload requests. Try again shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = AudioPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid audio request." },
      { status: 400 }
    );
  }

  try {
    if (parsed.data.action === "signRead") {
      const playbackUrl = await getAudioReadUrl({
        storageBackend: parsed.data.storageBackend,
        storagePath: parsed.data.storagePath,
      });
      if (!playbackUrl) {
        return NextResponse.json(
          { error: "Could not resolve audio playback URL." },
          { status: 404 }
        );
      }
      return NextResponse.json({ playbackUrl });
    }

    const target = await prepareAudioUploadTarget({
      profileScope: parsed.data.profileScope,
      fileName: parsed.data.fileName,
      mimeType: parsed.data.mimeType,
      sizeBytes: parsed.data.sizeBytes,
    });
    return NextResponse.json(target);
  } catch (err) {
    if (err instanceof StorageConfigError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Audio request failed." },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = DeleteAudioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid delete audio payload." },
      { status: 400 }
    );
  }

  await deleteStoredAudio(parsed.data);
  return NextResponse.json({ ok: true });
}
