import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { addReaction, getProfileById } from "@/lib/db/profiles";

const ReactionInputSchema = z.object({
  profileId: z.string().min(1),
  profileSlug: z.string().min(1),
  emoji: z.string().trim().min(1).max(16),
  message: z.string().trim().max(600).optional(),
  suspicionScore: z.number().int().min(0).max(100).optional(),
  gameOutcome: z.string().max(40).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = ReactionInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid reaction payload" },
        { status: 400 }
      );
    }

    const profile = await getProfileById(parsed.data.profileId);
    if (!profile || profile.slug !== parsed.data.profileSlug) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const saved = await addReaction({
      id: crypto.randomUUID(),
      profileId: parsed.data.profileId,
      profileSlug: parsed.data.profileSlug,
      emoji: parsed.data.emoji,
      message: parsed.data.message,
      suspicionScore: parsed.data.suspicionScore,
      gameOutcome: parsed.data.gameOutcome,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ reaction: saved }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to save reaction" },
      { status: 500 }
    );
  }
}
