import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import {
  addReaction,
  getProfileById,
  StorageConfigError,
} from "@/lib/db/profiles";
import { checkRateLimit, getClientIpHash } from "@/lib/security/rateLimit";
import { safeTokenMatch } from "@/lib/security/tokens";

const ALLOWED_EMOJIS = ["🥳", "🥹", "😂", "❤️", "🎂"] as const;

const ReactionInputSchema = z.object({
  profileId: z.string().trim().min(1).max(64),
  profileSlug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{2,40}$/),
  accessToken: z.string().min(1).max(64).optional(),
  emoji: z.enum(ALLOWED_EMOJIS),
  message: z.string().trim().max(300).optional(),
  suspicionScore: z.number().int().min(0).max(100).optional(),
  gameOutcome: z.enum(["great", "okay", "chaotic"]).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = ReactionInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid reaction payload." },
        { status: 400 }
      );
    }

    const ipHash = getClientIpHash(request);
    const rl = await checkRateLimit(
      "public-reaction",
      `${ipHash}:${parsed.data.profileId}`,
      5,
      900
    );
    if (rl.misconfigured) {
      return NextResponse.json(
        { error: "Service unavailable." },
        { status: 503 }
      );
    }
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many reactions submitted. Please wait before trying again." },
        {
          status: 429,
          headers: { "Retry-After": String(rl.retryAfterSeconds) },
        }
      );
    }

    const profile = await getProfileById(parsed.data.profileId);
    const isAdmin = await isAdminAuthenticated();

    if (
      !profile ||
      profile.slug !== parsed.data.profileSlug ||
      (profile.status !== "ready" && !isAdmin)
    ) {
      return NextResponse.json({ error: "Not authorized." }, { status: 403 });
    }

    if (profile.requireToken && !isAdmin) {
      if (
        typeof parsed.data.accessToken !== "string" ||
        !safeTokenMatch(parsed.data.accessToken, profile.accessToken)
      ) {
        return NextResponse.json({ error: "Not authorized." }, { status: 403 });
      }
    }

    const saved = await addReaction({
      id: crypto.randomUUID(),
      profileId: profile.id,
      profileSlug: profile.slug,
      emoji: parsed.data.emoji,
      message: parsed.data.message || undefined,
      suspicionScore: parsed.data.suspicionScore,
      gameOutcome: parsed.data.gameOutcome,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ reaction: saved }, { status: 201 });
  } catch (err) {
    if (err instanceof StorageConfigError) {
      return NextResponse.json(
        { error: "Service unavailable." },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Failed to save reaction." },
      { status: 400 }
    );
  }
}
