import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import { assertSameOrigin } from "@/lib/security/origin";
import { isSupabaseConfigured } from "@/lib/db/supabaseAdmin";
import { MAX_AUDIO_BYTES, writeLocalAudioFile } from "@/lib/audio/audioStorage";

export async function PUT(request: Request) {
  if (!assertSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (
    isSupabaseConfigured() ||
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL === "1"
  ) {
    return NextResponse.json(
      { error: "Local audio upload is disabled in production." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const key = searchParams.get("key") ?? "";

  try {
    const ab = await request.arrayBuffer();
    if (ab.byteLength === 0 || ab.byteLength > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        { error: "Audio size must be between 1 byte and 10 MB." },
        { status: 400 }
      );
    }
    await writeLocalAudioFile(key, Buffer.from(ab));
    return NextResponse.json({ ok: true, key });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Local audio upload failed." },
      { status: 400 }
    );
  }
}
