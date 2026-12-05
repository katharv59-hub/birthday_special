import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import { getProfileBySlug, StorageConfigError } from "@/lib/db/profiles";
import { checkRateLimit, getClientIpHash } from "@/lib/security/rateLimit";
import {
  safeNormalizedSecretMatch,
  safeTokenMatch,
} from "@/lib/security/tokens";

const VerifySchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]{2,40}$/),
  answer: z.string().trim().min(1).max(120),
  accessToken: z.string().min(1).max(64).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = VerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Invalid request." },
        { status: 400 }
      );
    }

    const ipHash = getClientIpHash(request);
    const rl = await checkRateLimit(
      "verify-passcode",
      `${ipHash}:${parsed.data.slug}`,
      10,
      600
    );
    if (rl.misconfigured) {
      return NextResponse.json(
        { ok: false, error: "Service unavailable." },
        { status: 503 }
      );
    }
    if (!rl.allowed) {
      return NextResponse.json(
        { ok: false, error: "Too many attempts. Try again shortly." },
        {
          status: 429,
          headers: { "Retry-After": String(rl.retryAfterSeconds) },
        }
      );
    }

    const profile = await getProfileBySlug(parsed.data.slug);
    const isAdmin = await isAdminAuthenticated();
    const statusOk = Boolean(
      profile && (profile.status === "ready" || isAdmin)
    );

    const tokenOk = Boolean(
      profile &&
        (!profile.requireToken ||
          isAdmin ||
          (typeof parsed.data.accessToken === "string" &&
            safeTokenMatch(parsed.data.accessToken, profile.accessToken)))
    );

    const hasPasscode = Boolean(profile?.passcodeAnswer);
    const answerOk =
      hasPasscode &&
      safeNormalizedSecretMatch(parsed.data.answer, profile!.passcodeAnswer!);

    // Uniform 401 prevents probing whether a slug or passcode exists
    if (!statusOk || !tokenOk || !answerOk) {
      return NextResponse.json(
        { ok: false, error: "Verification failed." },
        { status: 401 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof StorageConfigError) {
      return NextResponse.json(
        { ok: false, error: "Service unavailable." },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { ok: false, error: "Verification failed." },
      { status: 400 }
    );
  }
}
